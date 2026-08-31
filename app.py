import os

from flask import Flask, render_template, request, jsonify
from flask_cors import CORS

from model.fruitnet import FruitNet


app = Flask(__name__)

CORS(app)


# Allowed image types
ALLOWED_EXTENSIONS = {
    "png",
    "jpg",
    "jpeg"
}


# Maximum image size = 2 MB
app.config["MAX_CONTENT_LENGTH"] = 2 * 1024 * 1024


# ONNX model path
MODEL_PATH = os.path.join(
    "config",
    "fruit_classifier_v3_transfer_learning.onnx"
)


# Load ONNX model
model = FruitNet(MODEL_PATH)


def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


@app.route("/", methods=["GET"])
def main():
    return render_template("index.html")


@app.route("/", methods=["POST"])
def predict():

    # Check file exists
    if "file" not in request.files:
        return jsonify({
            "message": "No image found."
        }), 400

    file = request.files["file"]

    # Check file selected
    if file.filename == "":
        return jsonify({
            "message": "Image wasn't selected."
        }), 400

    # Check extension
    if file and allowed_file(file.filename):

        try:
            image_data = file.read()

            label, percentage = model.predict(image_data)

            return jsonify({
                "label": label,
                "percentage": percentage
            })

        except Exception as error:

            print("Prediction Error:", error)

            return jsonify({
                "message": "Unable to analyze the image."
            }), 500

    return jsonify({
        "message": "Only JPEG or PNG images are allowed."
    }), 400


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "message": "Image size must be less than 2 MB."
    }), 413


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=False
    )