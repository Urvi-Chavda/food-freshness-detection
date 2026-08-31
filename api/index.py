import os
import sys

# Project root directory
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Add project root to Python path
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
from model.fruitnet import FruitNet


# Flask application
app = Flask(
    __name__,
    template_folder=os.path.join(ROOT_DIR, "templates"),
    static_folder=os.path.join(ROOT_DIR, "static")
)

CORS(app)


# Allowed image extensions
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg"}

# Maximum upload size = 2 MB
app.config["MAX_CONTENT_LENGTH"] = 2 * 1024 * 1024


# ONNX Model Path
MODEL_PATH = os.path.join(
    ROOT_DIR,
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

    # Check image exists
    if "file" not in request.files:
        return jsonify({
            "message": "No image found."
        }), 400

    file = request.files["file"]

    # Check image selected
    if file.filename == "":
        return jsonify({
            "message": "Image wasn't selected."
        }), 400

    # Validate and predict
    if file and allowed_file(file.filename):
        try:
            label, percentage = model.predict(file.read())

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