const SERVER_IP = window.location.origin;

const MIN_CONFIDENCE = 70;

const HISTORY_KEY = "foodFreshPredictionHistory";
const MAX_HISTORY_ITEMS = 10;


// ==========================================
// PARTICLES
// ==========================================

if (
  typeof particlesJS !== "undefined" &&
  typeof particlesConfig !== "undefined"
) {
  particlesJS(
    "particles-js",
    particlesConfig
  );
}


// ==========================================
// DOM ELEMENTS
// ==========================================

const selectElement =
  document.getElementById("options");

const dragDropElement =
  document.getElementById("drag-n-drop");

const webcamElement =
  document.getElementById("webcam");

const resultElement =
  document.getElementById("result");

const resultMessageElement =
  document.getElementById("result-msg");


// ==========================================
// SELECT DETECTION METHOD
// ==========================================

function selectOption() {

  hideResult();

  if (
    selectElement.value === "drag-n-drop"
  ) {

    dragDropElement.style.display =
      "block";

    webcamElement.style.display =
      "none";

  } else if (
    selectElement.value === "webcam"
  ) {

    dragDropElement.style.display =
      "none";

    webcamElement.style.display =
      "block";

  }

}


// ==========================================
// IMAGE UPLOAD
// ==========================================

function classify(event) {

  event.preventDefault();

  const fileField =
    document.getElementById("fileElem");

  if (
    !fileField.files ||
    fileField.files.length === 0
  ) {

    alert(
      "Please select a food image first."
    );

    return;
  }

  const formData =
    new FormData();

  formData.append(
    "file",
    fileField.files[0]
  );

  classifyFromCam(
    formData
  );

}


// ==========================================
// SEND IMAGE TO FLASK SERVER
// ==========================================

async function classifyFromCam(shot) {

  try {

    showLoading();

    const response =
      await fetch(
        SERVER_IP + "/",
        {
          method: "POST",
          body: shot
        }
      );

    const result =
      await response.json();

    if (!response.ok) {

      hideResult();

      alert(
        result.message ||
        "Unable to analyze the image."
      );

      return;
    }

    outputResult(result);

  } catch (error) {

    console.error(
      "Prediction Error:",
      error
    );

    hideResult();

    alert(
      "Unable to connect to the Food Freshness Detection server."
    );

  }

}


// ==========================================
// LOADING STATE
// ==========================================

function showLoading() {

  resultElement.style.display =
    "block";

  resultElement.classList.remove(
    "fresh-result",
    "spoiled-result",
    "unknown-result"
  );

  resultMessageElement.innerHTML = `

    <div class="analysis-loading">

      <div class="loading-spinner"></div>

      <div>

        <strong>
          Analyzing Food Image...
        </strong>

        <span>
          AI model is checking food type and freshness.
        </span>

      </div>

    </div>

  `;

}


function hideResult() {

  resultElement.style.display =
    "none";

}


// ==========================================
// LABEL PARSER
// ==========================================

function parsePredictionLabel(label) {

  const cleanLabel =
    String(label || "")
      .replace(/_/g, " ")
      .replace(/-/g, " ")
      .trim();

  const lowerLabel =
    cleanLabel.toLowerCase();

  let status =
    "Unknown";

  let food =
    cleanLabel;


  if (
    lowerLabel.includes("rotten") ||
    lowerLabel.includes("spoiled")
  ) {

    status =
      "Spoiled";

    food =
      cleanLabel
        .replace(/rotten/gi, "")
        .replace(/spoiled/gi, "")
        .trim();

  } else if (
    lowerLabel.includes("fresh")
  ) {

    status =
      "Fresh";

    food =
      cleanLabel
        .replace(/fresh/gi, "")
        .trim();

  }


  food =
    food
      .toLowerCase()
      .replace(
        /\b\w/g,
        char => char.toUpperCase()
      );


  if (!food) {

    food =
      "Food";

  }


  return {
    food,
    status
  };

}


// ==========================================
// FOOD EMOJI
// ==========================================

function getFoodEmoji(food) {

  const name =
    String(food).toLowerCase();

  if (
    name.includes("apple")
  ) {
    return "🍎";
  }

  if (
    name.includes("banana")
  ) {
    return "🍌";
  }

  if (
    name.includes("orange")
  ) {
    return "🍊";
  }

  return "🍽️";

}


// ==========================================
// LOW CONFIDENCE RESULT
// ==========================================

function outputLowConfidence(confidence) {

  resultElement.classList.remove(
    "fresh-result",
    "spoiled-result"
  );

  resultElement.classList.add(
    "unknown-result"
  );

  resultMessageElement.innerHTML = `

    <div class="prediction-summary">

      <div class="prediction-food-icon">
        ⚠️
      </div>

      <div class="prediction-main">

        <span class="prediction-label">
          Detection Status
        </span>

        <h2>
          Unable to Identify Confidently
        </h2>

      </div>

      <div class="status-pill unknown-result">
        ? Unsure
      </div>

    </div>


    <div class="prediction-item">

      <span class="metric-label">
        Model Confidence
      </span>

      <strong>
        ${confidence.toFixed(1)}%
      </strong>

      <div class="metric-bar">

        <div
          class="metric-fill confidence-fill"
          style="width:${confidence}%">
        </div>

      </div>

    </div>


    <div class="recommendation-box">

      <div class="recommendation-icon">
        📷
      </div>

      <div>

        <span>
          Camera Guidance
        </span>

        <strong>
          Move the fruit closer, keep it inside the guide box,
          use good lighting and a plain background.
        </strong>

      </div>

    </div>


    <div class="result-note">
      Predictions below ${MIN_CONFIDENCE}% confidence
      are not treated as final results.
    </div>

  `;

  resultElement.style.display =
    "block";

  resultElement.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });

  speak(
    "Low confidence prediction. Please move the fruit closer to the camera."
  );

}


// ==========================================
// FINAL OUTPUT RESULT
// ==========================================

function outputResult(result) {

  const prediction =
    parsePredictionLabel(
      result.label
    );

  const food =
    prediction.food;

  const status =
    prediction.status;

  let confidence =
    Number(
      result.percentage
    );


  if (
    Number.isNaN(confidence)
  ) {

    confidence = 0;

  }


  confidence =
    Math.max(
      0,
      Math.min(
        100,
        confidence
      )
    );


  // Low-confidence handling
  if (
    confidence < MIN_CONFIDENCE
  ) {

    outputLowConfidence(
      confidence
    );

    return;
  }


  let freshnessScore;
  let spoilageRisk;
  let recommendation;
  let statusIcon;
  let statusClass;


  if (
    status === "Fresh"
  ) {

    freshnessScore =
      confidence;

    spoilageRisk =
      100 - confidence;

    recommendation =
      "Looks fresh based on visual analysis.";

    statusIcon =
      "✓";

    statusClass =
      "fresh-result";

  } else if (
    status === "Spoiled"
  ) {

    freshnessScore =
      100 - confidence;

    spoilageRisk =
      confidence;

    recommendation =
      "Visual signs of spoilage detected. Inspect carefully before use.";

    statusIcon =
      "!";

    statusClass =
      "spoiled-result";

  } else {

    freshnessScore =
      confidence;

    spoilageRisk =
      100 - confidence;

    recommendation =
      "Prediction completed. Manual inspection is also recommended.";

    statusIcon =
      "?";

    statusClass =
      "unknown-result";

  }


  freshnessScore =
    Math.max(
      0,
      Math.min(
        100,
        freshnessScore
      )
    );


  spoilageRisk =
    Math.max(
      0,
      Math.min(
        100,
        spoilageRisk
      )
    );


  const foodEmoji =
    getFoodEmoji(food);


  resultElement.classList.remove(
    "fresh-result",
    "spoiled-result",
    "unknown-result"
  );

  resultElement.classList.add(
    statusClass
  );


  resultMessageElement.innerHTML = `

    <div class="prediction-summary">

      <div class="prediction-food-icon">
        ${foodEmoji}
      </div>


      <div class="prediction-main">

        <span class="prediction-label">
          Detected Food
        </span>

        <h2>
          ${food}
        </h2>

      </div>


      <div class="status-pill ${statusClass}">

        <span>
          ${statusIcon}
        </span>

        ${status}

      </div>

    </div>


    <div class="prediction-grid">


      <div class="prediction-item">

        <span class="metric-label">
          Model Confidence
        </span>

        <strong>
          ${confidence.toFixed(1)}%
        </strong>

        <div class="metric-bar">

          <div
            class="metric-fill confidence-fill"
            style="width:${confidence}%">
          </div>

        </div>

      </div>


      <div class="prediction-item">

        <span class="metric-label">
          Freshness Score
        </span>

        <strong>
          ${freshnessScore.toFixed(1)}%
        </strong>

        <div class="metric-bar">

          <div
            class="metric-fill freshness-fill"
            style="width:${freshnessScore}%">
          </div>

        </div>

      </div>


      <div class="prediction-item">

        <span class="metric-label">
          Spoilage Risk
        </span>

        <strong>
          ${spoilageRisk.toFixed(1)}%
        </strong>

        <div class="metric-bar">

          <div
            class="metric-fill spoilage-fill"
            style="width:${spoilageRisk}%">
          </div>

        </div>

      </div>

    </div>


    <div class="recommendation-box">

      <div class="recommendation-icon">
        💡
      </div>

      <div>

        <span>
          AI Recommendation
        </span>

        <strong>
          ${recommendation}
        </strong>

      </div>

    </div>


    <div class="result-note">
      Model confidence is the classifier's prediction confidence.
      Freshness score and spoilage risk are visual indicators derived
      from the predicted class and are not laboratory measurements.
    </div>

  `;


  // SAVE TO HISTORY
  savePredictionHistory(
    food,
    status,
    confidence
  );


  resultElement.style.display =
    "block";


  resultElement.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });


  speak(
    `${food} detected. ` +
    `The food appears ${status}. ` +
    `Model confidence is ${confidence.toFixed(1)} percent.`
  );

}


// ==========================================
// TEXT TO SPEECH
// ==========================================

function speak(text) {

  if (
    "speechSynthesis" in window
  ) {

    window
      .speechSynthesis
      .cancel();


    const utterance =
      new SpeechSynthesisUtterance(
        text
      );


    utterance.lang =
      "en-US";

    utterance.rate =
      0.95;


    window
      .speechSynthesis
      .speak(
        utterance
      );

  }

}


// ==========================================
// PREDICTION HISTORY
// ==========================================

function getPredictionHistory() {

  try {

    const storedHistory =
      localStorage.getItem(
        HISTORY_KEY
      );

    return storedHistory
      ? JSON.parse(storedHistory)
      : [];

  } catch (error) {

    console.error(
      "History Read Error:",
      error
    );

    return [];

  }

}


function savePredictionHistory(
  food,
  status,
  confidence
) {

  const history =
    getPredictionHistory();


  const prediction = {

    food: food,

    status: status,

    confidence:
      Number(confidence).toFixed(1),

    timestamp:
      new Date().toISOString()

  };


  history.unshift(
    prediction
  );


  const limitedHistory =
    history.slice(
      0,
      MAX_HISTORY_ITEMS
    );


  try {

    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(
        limitedHistory
      )
    );

  } catch (error) {

    console.error(
      "History Save Error:",
      error
    );

  }


  renderPredictionHistory();

}


function formatHistoryTime(timestamp) {

  const date =
    new Date(timestamp);


  if (
    Number.isNaN(
      date.getTime()
    )
  ) {

    return "-";

  }


  return date.toLocaleString(
    undefined,
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }
  );

}


function renderPredictionHistory() {

  const historyBody =
    document.getElementById(
      "history-body"
    );


  if (!historyBody) {

    return;

  }


  const history =
    getPredictionHistory();


  if (
    history.length === 0
  ) {

    historyBody.innerHTML = `

      <tr class="empty-history">

        <td colspan="4">
          No predictions yet.
        </td>

      </tr>

    `;

    return;

  }


  historyBody.innerHTML =
    history
      .map(
        item => {

          const emoji =
            getFoodEmoji(
              item.food
            );


          let statusClass =
            "history-unknown";


          if (
            item.status === "Fresh"
          ) {

            statusClass =
              "history-fresh";

          } else if (
            item.status === "Spoiled"
          ) {

            statusClass =
              "history-spoiled";

          }


          return `

            <tr>

              <td>

                <div class="history-food">

                  <span>
                    ${emoji}
                  </span>

                  <strong>
                    ${item.food}
                  </strong>

                </div>

              </td>


              <td>

                <span
                  class="history-status ${statusClass}"
                >
                  ${item.status}
                </span>

              </td>


              <td>

                <strong>
                  ${item.confidence}%
                </strong>

              </td>


              <td>
                ${formatHistoryTime(item.timestamp)}
              </td>

            </tr>

          `;

        }
      )
      .join("");

}


// ==========================================
// CLEAR HISTORY
// ==========================================

function clearPredictionHistory() {

  const history =
    getPredictionHistory();


  if (
    history.length === 0
  ) {

    return;

  }


  const confirmed =
    confirm(
      "Are you sure you want to clear prediction history?"
    );


  if (!confirmed) {

    return;

  }


  localStorage.removeItem(
    HISTORY_KEY
  );


  renderPredictionHistory();

}


// ==========================================
// LOAD HISTORY ON PAGE START
// ==========================================

window.addEventListener(
  "DOMContentLoaded",
  function() {

    renderPredictionHistory();

  }
);