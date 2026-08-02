# adaptive-gossip-failure-detector
Adaptive Gossip-Based Distributed Failure Detection with Network Stress Simulation

## Run locally

From the repository root on Windows:

```powershell
.\venv\Scripts\Activate.ps1
pip install -r backend\requirements.txt
python backend\app.py
```

Then open http://127.0.0.1:5000 in a browser.

## Tests

```powershell
.\venv\Scripts\python.exe -m pytest backend\tests -q
```
