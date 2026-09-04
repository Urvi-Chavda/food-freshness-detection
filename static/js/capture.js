const videoWidth = 640;

let videoHeight = 480;
let streaming = false;
let currentStream = null;

const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const webcamButton = document.getElementById("webcam-classify-btn");


// ===============================
// START CAMERA
// ===============================

async function webcamSetUp() {

  try {

    stopCamera();

    if (
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {

      alert("Your browser does not support camera access.");
      return;

    }


    // Mobile: prefer rear/back camera
    // Laptop/Desktop: uses available webcam
    const constraints = {

      video: {
        facingMode: {
          ideal: "environment"
        },

        width: {
          ideal: 1280
        },

        height: {
          ideal: 720
        }
      },

      audio: false
    };


    let stream;

    try {

      stream =
        await navigator.mediaDevices.getUserMedia(
          constraints
        );

    }

    catch (constraintError) {

      console.warn(
        "Rear camera preference failed. Trying default camera:",
        constraintError
      );


      // Fallback for laptop or unsupported devices
      stream =
        await navigator.mediaDevices.getUserMedia({

          video: true,
          audio: false

        });

    }


    currentStream = stream;

    video.srcObject = stream;


    video.setAttribute(
      "playsinline",
      ""
    );

    video.setAttribute(
      "autoplay",
      ""
    );

    video.setAttribute(
      "muted",
      ""
    );


    video.onloadedmetadata =
      async function () {

        try {

          await video.play();

          streaming = true;

          videoHeight =
            video.videoHeight ||
            480;


          if (webcamButton) {

            webcamButton.disabled = false;

            webcamButton.innerHTML =
              "📸 Analyze Live Frame";

          }


          const track =
            currentStream
              ?.getVideoTracks?.()[0];


          if (track) {

            const settings =
              track.getSettings();

            console.log(
              "Camera started successfully:",
              {
                width:
                  settings.width ||
                  video.videoWidth,

                height:
                  settings.height ||
                  video.videoHeight,

                facingMode:
                  settings.facingMode ||
                  "unknown",

                deviceId:
                  settings.deviceId ||
                  "unknown"
              }
            );

          }

        }

        catch (playError) {

          console.error(
            "Video Play Error:",
            playError
          );

          alert(
            "Camera opened but video could not start."
          );

        }

      };


  }

  catch (error) {

    console.error(
      "Camera Start Error:",
      error
    );


    if (webcamButton) {

      webcamButton.disabled = true;

      webcamButton.innerHTML =
        "Camera Not Available";

    }


    if (
      error.name === "NotAllowedError"
    ) {

      alert(
        "Camera permission is blocked. Please allow camera access from browser settings."
      );

    }

    else if (
      error.name === "NotFoundError"
    ) {

      alert(
        "No camera was found on this device."
      );

    }

    else if (
      error.name === "NotReadableError"
    ) {

      alert(
        "Camera is being used by another application. Close Camera, WhatsApp, Zoom, Teams or Meet and try again."
      );

    }

    else if (
      error.name === "OverconstrainedError"
    ) {

      alert(
        "The selected camera configuration is not supported."
      );

    }

    else if (
      error.name === "SecurityError"
    ) {

      alert(
        "Camera access requires a secure HTTPS connection."
      );

    }

    else {

      alert(
        `Camera Error: ${error.name} - ${error.message}`
      );

    }

  }

}


// ===============================
// CAPTURE CAMERA FRAME
// ===============================

function takePictureAndClassify() {

  if (
    !streaming ||
    !video.srcObject ||
    video.readyState < 2
  ) {

    alert(
      "Camera is not ready yet."
    );

    return;

  }


  const sourceWidth =
    video.videoWidth;

  const sourceHeight =
    video.videoHeight;


  if (
    !sourceWidth ||
    !sourceHeight
  ) {

    alert(
      "Unable to read camera frame."
    );

    return;

  }


  // Capture center 60% area
  const cropSize =
    Math.min(
      sourceWidth,
      sourceHeight
    ) * 0.60;


  const startX =
    (sourceWidth - cropSize) / 2;

  const startY =
    (sourceHeight - cropSize) / 2;


  canvas.width = 224;
  canvas.height = 224;


  const context =
    canvas.getContext("2d");


  context.clearRect(
    0,
    0,
    canvas.width,
    canvas.height
  );


  context.drawImage(

    video,

    startX,
    startY,

    cropSize,
    cropSize,

    0,
    0,

    224,
    224

  );


  canvas.toBlob(

    function(blob) {

      if (!blob) {

        alert(
          "Unable to capture image from camera."
        );

        return;

      }


      const file =
        new File(

          [blob],

          "camera_capture.jpg",

          {
            type: "image/jpeg"
          }

        );


      const formData =
        new FormData();


      formData.append(
        "file",
        file
      );


      classifyFromCam(
        formData
      );

    },

    "image/jpeg",

    0.95

  );

}


// ===============================
// STOP CAMERA
// ===============================

function stopCamera() {

  if (currentStream) {

    currentStream
      .getTracks()
      .forEach(
        track => track.stop()
      );

    currentStream = null;

  }


  if (video) {

    video.pause();

    video.srcObject = null;

  }


  streaming = false;


  if (webcamButton) {

    webcamButton.disabled = true;

    webcamButton.innerHTML =
      "Starting Camera...";

  }

}


// ===============================
// INITIALIZE
// ===============================

function initializeCameraEvents() {

  if (webcamButton) {

    webcamButton.disabled = true;

    webcamButton.innerHTML =
      "Starting Camera...";


    webcamButton.addEventListener(
      "click",
      function(event) {

        event.preventDefault();

        takePictureAndClassify();

      }
    );

  }


  if (typeof selectElement !== "undefined" && selectElement) {

    selectElement.addEventListener(
      "change",
      function() {

        if (
          selectElement.value === "webcam"
        ) {

          webcamSetUp();

        }

        else {

          stopCamera();

        }

      }
    );

  }

}


window.addEventListener(
  "load",
  initializeCameraEvents
);


window.addEventListener(
  "beforeunload",
  stopCamera
);


window.addEventListener(
  "pagehide",
  stopCamera
);