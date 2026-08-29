const SERVER_IP = window.location.origin;

particlesJS("particles-js", particlesConfig);

const selectElement = document.getElementById("options");
const dragDropElement = document.getElementById("drag-n-drop");
const webcamElement = document.getElementById("webcam");
const resultElement = document.getElementById("result");
const resultMessageElement = document.getElementById("result-msg");
const historyBody = document.getElementById("history-body");

function selectOption() {
  resultElement.style.display = "none";

  if (selectElement.value === "drag-n-drop") {
    dragDropElement.style.display = "block";
    webcamElement.style.display = "none";

    if (typeof stopCamera === "function") {
      stopCamera();
    }
  } else {
    dragDropElement.style.display = "none";
    webcamElement.style.display = "block";

    if (typeof webcamSetUp === "function") {
      webcamSetUp();
    }
  }
}

async function classify(e) {
  e.preventDefault();

  const fileField = document.getElementById("fileElem");

  if (!fileField || !fileField.files || fileField.files.length === 0) {
    alert("Please select an image first.");
    return;
  }

  const file = fileField.files[0];

  if (file.size > 2 * 1024 * 1024) {
    alert("Image size must be less than 2 MB.");
    return;
  }

  const formData = new FormData();
  formData.append("file", file);

  await classifyFromCam(formData);
}

async function classifyFromCam(formData) {
  try {
    showLoadingState(true);

    const response = await fetch(SERVER_IP + "/", {
      method: "POST",
      body: formData,
    });

    let result;

    try {
      result = await response.json();
    } catch (jsonError) {
      throw new Error("Server returned an invalid response.");
    }

    if (!response.ok) {
      throw new Error(result.message || "Prediction failed.");
    }

    outputResult(result);
  } catch (error) {
    console.error("Prediction Error:", error);

    alert(
      "Prediction failed.\n\n" +
        error.message +
        "\n\nPlease try again with another image."
    );
  } finally {
    showLoadingState(false);
  }
}

function outputResult(result) {
  if (!result || !result.label) {
    alert("Invalid prediction received from server.");
    return;
  }

  const rawLabel = String(result.label).toLowerCase().trim();
  const confidence = Number(result.percentage) || 0;

  let fruitName = "Unknown";
  let freshnessStatus = "Unknown";

  if (rawLabel.includes("apple")) {
    fruitName = "Apple";
  } else if (rawLabel.includes("banana")) {
    fruitName = "Banana";
  } else if (rawLabel.includes("orange")) {
    fruitName = "Orange";
  }

  if (rawLabel.includes("fresh")) {
    freshnessStatus = "Fresh";
  }

  if (rawLabel.includes("rotten")) {
    freshnessStatus = "Spoiled";
  }

  if (confidence < 70) {
    resultElement.style.display = "block";

    resultMessageElement.innerHTML = `
      <div class="prediction-card low-confidence">
        <div class="result-icon">⚠️</div>

        <h3>Low Confidence Prediction</h3>

        <p>
          The AI could not confidently identify this fruit.
        </p>

        <div class="prediction-info">
          <div class="info-row">
            <span>Possible Food</span>
            <strong>${fruitName}</strong>
          </div>

          <div class="info-row">
            <span>Model Confidence</span>
            <strong>${confidence.toFixed(2)}%</strong>
          </div>
        </div>

        <div class="recommendation warning">
          Move the fruit closer to the camera, improve lighting,
          and keep the fruit inside the center guide.
        </div>
      </div>
    `;

    scrollToResult();
    return;
  }

  const freshnessScore =
    freshnessStatus === "Fresh"
      ? confidence
      : Math.max(0, 100 - confidence);

  const spoilageRisk =
    freshnessStatus === "Spoiled"
      ? confidence
      : Math.max(0, 100 - confidence);

  let statusIcon = freshnessStatus === "Fresh" ? "✓" : "⚠";
  let recommendation = "";

  if (freshnessStatus === "Fresh") {
    recommendation =
      "Looks fresh based on visual analysis. Store properly and consume while fresh.";
  } else {
    recommendation =
      "Visible spoilage characteristics were detected. Please inspect the fruit carefully before use.";
  }

  resultElement.style.display = "block";

  resultMessageElement.innerHTML = `
    <div class="prediction-card">

      <div class="result-header">
        <div class="result-icon">
          ${freshnessStatus === "Fresh" ? "🍃" : "⚠️"}
        </div>

        <div>
          <span class="result-label">Detected Food</span>
          <h2>${fruitName}</h2>
        </div>
      </div>

      <div class="freshness-status ${
        freshnessStatus === "Fresh" ? "fresh" : "spoiled"
      }">
        ${statusIcon} ${freshnessStatus}
      </div>

      <div class="prediction-details">

        <div class="metric-card">
          <span>Model Confidence</span>
          <strong>${confidence.toFixed(2)}%</strong>

          <div class="metric-progress">
            <div
              class="metric-progress-fill"
              style="width:${Math.min(confidence, 100)}%"
            ></div>
          </div>
        </div>

        <div class="metric-card">
          <span>Freshness Score</span>
          <strong>${freshnessScore.toFixed(2)}%</strong>

          <div class="metric-progress">
            <div
              class="metric-progress-fill"
              style="width:${Math.min(freshnessScore, 100)}%"
            ></div>
          </div>
        </div>

        <div class="metric-card">
          <span>Spoilage Risk</span>
          <strong>${spoilageRisk.toFixed(2)}%</strong>

          <div class="metric-progress">
            <div
              class="metric-progress-fill"
              style="width:${Math.min(spoilageRisk, 100)}%"
            ></div>
          </div>
        </div>

      </div>

      <div class="recommendation">
        <strong>AI Recommendation</strong>
        <p>${recommendation}</p>
      </div>

      <div class="result-disclaimer">
        Freshness Score and Spoilage Risk are visual AI indicators
        derived from model confidence. They are not laboratory measurements.
      </div>

    </div>
  `;

  addPredictionToHistory({
    fruit: fruitName,
    status: freshnessStatus,
    confidence: confidence,
  });

  speak(
    `${fruitName} detected. ${freshnessStatus}. Model confidence ${confidence.toFixed(
      1
    )} percent.`
  );

  scrollToResult();
}

function addPredictionToHistory(prediction) {
  if (!historyBody) return;

  const predictions = getPredictionHistory();

  predictions.unshift({
    ...prediction,
    timestamp: new Date().toLocaleString(),
  });

  if (predictions.length > 10) {
    predictions.pop();
  }

  localStorage.setItem(
    "foodFreshPredictionHistory",
    JSON.stringify(predictions)
  );

  renderPredictionHistory();
}

function getPredictionHistory() {
  try {
    const stored = localStorage.getItem("foodFreshPredictionHistory");

    if (!stored) {
      return [];
    }

    return JSON.parse(stored);
  } catch (error) {
    console.error("Unable to load prediction history:", error);
    return [];
  }
}

function renderPredictionHistory() {
  if (!historyBody) return;

  const predictions = getPredictionHistory();

  if (predictions.length === 0) {
    historyBody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align:center;">
          No predictions yet.
        </td>
      </tr>
    `;

    return;
  }

  historyBody.innerHTML = predictions
    .map(
      (prediction) => `
        <tr>
          <td>${prediction.fruit}</td>

          <td>
            <span class="history-status ${
              prediction.status === "Fresh" ? "fresh" : "spoiled"
            }">
              ${prediction.status}
            </span>
          </td>

          <td>${Number(prediction.confidence).toFixed(2)}%</td>

          <td>${prediction.timestamp}</td>
        </tr>
      `
    )
    .join("");
}

function clearPredictionHistory() {
  localStorage.removeItem("foodFreshPredictionHistory");
  renderPredictionHistory();
}

function showLoadingState(isLoading) {
  const classifyButton = document.getElementById("classify-btn");
  const webcamButton = document.getElementById("webcam-classify-btn");

  if (classifyButton) {
    classifyButton.disabled = isLoading;

    classifyButton.innerHTML = isLoading
      ? "Analyzing..."
      : "Analyze Freshness";
  }

  if (webcamButton) {
    webcamButton.disabled = isLoading;

    webcamButton.innerHTML = isLoading
      ? "Analyzing..."
      : "Analyze Live Frame";
  }
}

function scrollToResult() {
  if (!resultElement) return;

  setTimeout(() => {
    resultElement.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, 100);
}

function speak(text) {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = "en-US";
    utterance.rate = 1;
    utterance.pitch = 1;

    window.speechSynthesis.speak(utterance);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  renderPredictionHistory();

  if (selectElement) {
    selectOption();

    selectElement.addEventListener("change", selectOption);
  }
});