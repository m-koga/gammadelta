# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Masanobu Koga
"""Reference values for the tests of the computing layer, from python-control and slycot (SLICOT).

Run with `npm run reference` (needs `pip install control slycot`); it writes tests/reference/values.json, which is
committed: the tests themselves need no Python."""
import json, os
import numpy as np
import control as ct


def mat(M):
    return np.atleast_2d(np.asarray(M, dtype=float)).tolist()


def sys_json(G):
    return {"A": mat(G.A) if G.nstates else [], "B": mat(G.B) if G.nstates else [],
            "C": mat(G.C) if G.nstates else [[] for _ in range(G.noutputs)], "D": mat(G.D)}


def two_inertia(JM=0.01, JL=0.02, k=10.0, c=0.002, dM=0.02, dL=0.02, out="motor"):
    # states: motor speed, load speed, torsion angle; input: motor torque
    A = [[-(c + dM) / JM, c / JM, -k / JM], [c / JL, -(c + dL) / JL, k / JL], [1, -1, 0]]
    B = [[1 / JM], [0], [0]]
    C = [[1, 0, 0]] if out == "motor" else [[0, 1, 0]]
    return ct.ss(A, B, C, [[0]])


cases = {
    "siso": ct.ss(ct.tf([1, 3], [1, 0.2, 5, 2])),
    "lowdamp": ct.ss(ct.tf([1], [1, 0.01, 1])),
    "biproper": ct.ss(ct.tf([2, 1, 3], [1, 2, 4])),
    "mimo": ct.ss([[-1, 2, 0], [-2, -1, 0], [0, 0, -3]], [[1, 0], [0, 1], [1, 1]],
                  [[1, 0, 1], [0, 1, 0]], [[0, 0], [0.5, 0]]),
    "motor": two_inertia(),
    "load": two_inertia(out="load"),
}

out = {"versions": {"control": ct.__version__}, "systems": {}}
for name, G in cases.items():
    hinf, wpk = ct.linfnorm(G, tol=1e-10)
    stable = bool(np.all(np.real(G.poles()) < 0))
    D0 = np.allclose(G.D, 0)
    h2 = float(ct.norm(G, 2)) if stable and D0 else None
    hsv = [float(np.real(x)) for x in ct.hsvd(G)] if stable else None
    w = [0.1, 1.0, 3.0, 10.0]
    freq = []
    for wi in w:
        F = G(1j * wi)
        F = np.atleast_2d(F)
        freq.append({"w": wi, "re": mat(F.real), "im": mat(F.imag),
                     "sv": [float(s) for s in np.linalg.svd(F, compute_uv=False)]})
    out["systems"][name] = {"sys": sys_json(G), "hinf": float(hinf), "peak": float(wpk), "h2": h2, "hsv": hsv,
                            "freq": freq}

# Riccati equation of LQR as a check of ric()
A = np.array([[0, 1], [-2, -3]]); B = np.array([[0], [1]]); Q = np.diag([10.0, 1.0]); R = np.array([[0.5]])
X, _, _ = ct.care(A, B, Q, R)
out["care"] = {"A": mat(A), "B": mat(B), "Q": mat(Q), "R": mat(R), "X": mat(X)}

# the loop of the two-inertia system (motor speed) with the PI controller K = 0.2 + 1/s, and of 4/(s(s + 1)(s + 2)): stability
# margins (gain margin as a ratio, phase margin in degrees, their frequencies)
pi = ct.tf([0.2, 1], [1, 0])
loops = {"motor-pi": ct.ss(pi * ct.ss2tf(two_inertia())), "type3": ct.ss(ct.tf([4], [1, 3, 2, 0]))}
out["margins"] = {}
for name, L in loops.items():
    gm, pm, sm, wpc, wgc, wms = ct.stability_margins(L)
    fin = lambda x: float(x) if np.isfinite(x) else None  # JSON has no infinity or NaN: null (no crossing)
    out["margins"][name] = {"sys": sys_json(L), "gm": fin(gm), "pm": fin(pm), "wpc": fin(wpc), "wgc": fin(wgc),
                            "sm": fin(sm)}

# the step response of the closed loop T = L/(1 + L) of the two-inertia system with the PI controller, on 501 times
T = ct.feedback(loops["motor-pi"], 1)
t = np.linspace(0, 1, 501)
resp = ct.step_response(T, T=t)
out["step"] = {"sys": sys_json(ct.ss(T)), "tEnd": 1.0, "y": [float(v) for v in np.squeeze(resp.outputs)]}

# discretization of a third-order controller with the sampling period 0.01 s (Tustin and zero-order hold): the frequency
# responses of the discrete systems at w = 1, 10, 100 rad/s (the realizations differ, the responses do not)
Kc = ct.ss(ct.tf([20, 40, 10], [1, 12, 30, 0.1]))
out["c2d"] = {"sys": sys_json(Kc), "Ts": 0.01, "methods": {}}
for method in ["tustin", "zoh"]:
    Kd = ct.c2d(Kc, 0.01, method)
    rows = []
    for wi in [1.0, 10.0, 100.0]:
        F = complex(np.squeeze(Kd(np.exp(1j * wi * 0.01))))
        rows.append({"w": wi, "re": F.real, "im": F.imag})
    out["c2d"]["methods"][method] = rows

# balanced truncation of the two-inertia system (load speed) to 2 states: the frequency response of the reduced system
Gl = two_inertia(out="load")
Gr = ct.balred(Gl, 2, method="truncate")
out["balred"] = {"sys": sys_json(Gl), "r": 2, "freq": []}
for wi in [0.1, 1.0, 10.0, 30.0, 100.0]:
    F = complex(np.squeeze(Gr(1j * wi)))
    out["balred"]["freq"].append({"w": wi, "re": F.real, "im": F.imag})

path = os.path.join(os.path.dirname(__file__), "values.json")
with open(path, "w") as f:
    json.dump(out, f, indent=1)
print("wrote", path)
