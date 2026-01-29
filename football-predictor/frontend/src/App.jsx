import { useMemo, useState } from "react";

import openapi from "./api/openapi.json";

const parseMatches = (raw) =>
  raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [home, away] = line.split(",").map((value) => Number(value.trim()));
      if (Number.isNaN(home) || Number.isNaN(away)) {
        throw new Error("Invalid line. Use format: home,away");
      }
      return { home_goals: home, away_goals: away };
    });

const resolvePath = (paths, target) =>
  Object.keys(paths).find((pathKey) => pathKey.includes(target)) || target;

const App = () => {
  const [trainInput, setTrainInput] = useState("1,0\n2,2\n3,1");
  const [trainResult, setTrainResult] = useState(null);
  const [homeTeam, setHomeTeam] = useState("Team A");
  const [awayTeam, setAwayTeam] = useState("Team B");
  const [prediction, setPrediction] = useState(null);
  const [health, setHealth] = useState(null);
  const [status, setStatus] = useState("");

  const api = useMemo(() => {
    const baseUrl = openapi.servers?.[0]?.url ?? "";
    const trainPath = resolvePath(openapi.paths, "train");
    const predictPath = resolvePath(openapi.paths, "predict");
    const healthPath = resolvePath(openapi.paths, "health");
    return { baseUrl, trainPath, predictPath, healthPath };
  }, []);

  const runHealthCheck = async () => {
    setStatus("Checking API health...");
    try {
      const response = await fetch(`${api.baseUrl}${api.healthPath}`);
      const data = await response.json();
      setHealth(data);
      setStatus("Health check complete.");
    } catch (error) {
      setStatus(`Health check failed: ${error.message}`);
    }
  };

  const runTraining = async () => {
    setStatus("Training model...");
    try {
      const matches = parseMatches(trainInput);
      const response = await fetch(`${api.baseUrl}${api.trainPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matches }),
      });
      const data = await response.json();
      setTrainResult(data);
      setStatus("Training completed.");
    } catch (error) {
      setStatus(`Training failed: ${error.message}`);
    }
  };

  const runPrediction = async () => {
    setStatus("Requesting prediction...");
    try {
      const response = await fetch(`${api.baseUrl}${api.predictPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ home_team: homeTeam, away_team: awayTeam }),
      });
      const data = await response.json();
      setPrediction(data);
      setStatus("Prediction ready.");
    } catch (error) {
      setStatus(`Prediction failed: ${error.message}`);
    }
  };

  return (
    <div className="page">
      <header className="header">
        <div>
          <h1>Football Predictor</h1>
          <p>
            Contract: {openapi.info.title} v{openapi.info.version}
          </p>
        </div>
        <button type="button" onClick={runHealthCheck}>
          Check API Health
        </button>
      </header>

      <section className="panel">
        <h2>Train model</h2>
        <p>Enter one match per line in format: home,away</p>
        <textarea
          value={trainInput}
          onChange={(event) => setTrainInput(event.target.value)}
          rows={6}
        />
        <button type="button" onClick={runTraining}>
          Train
        </button>
        {trainResult && (
          <div className="result">
            <h3>Training result</h3>
            <pre>{JSON.stringify(trainResult, null, 2)}</pre>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Predict score</h2>
        <div className="form-grid">
          <label>
            Home team
            <input
              value={homeTeam}
              onChange={(event) => setHomeTeam(event.target.value)}
            />
          </label>
          <label>
            Away team
            <input
              value={awayTeam}
              onChange={(event) => setAwayTeam(event.target.value)}
            />
          </label>
        </div>
        <button type="button" onClick={runPrediction}>
          Predict
        </button>
        {prediction && (
          <div className="result">
            <h3>Prediction</h3>
            <pre>{JSON.stringify(prediction, null, 2)}</pre>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Status</h2>
        <p>{status || "Ready."}</p>
        {health && (
          <pre className="inline-result">{JSON.stringify(health, null, 2)}</pre>
        )}
      </section>
    </div>
  );
};

export default App;
