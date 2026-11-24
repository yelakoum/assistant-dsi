# Exact code shown in the overfitting video (src/videos/overfitting/data.ts).
import numpy as np
rng = np.random.default_rng(198)
x = np.linspace(0, 1, 10)
y = np.sin(2 * np.pi * x)
y += rng.normal(0, 0.2, 10)
xt = rng.uniform(0, 1, 20)
yt = np.sin(2 * np.pi * xt)
yt += rng.normal(0, 0.2, 20)
for d in [1, 3, 9]:
    c = np.polyfit(x, y, d)
    e = np.mean((np.polyval(c, x) - y)**2)
    et = np.mean((np.polyval(c, xt)-yt)**2)
    print(d, round(e, 3), round(et, 3))
