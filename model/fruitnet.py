import io
import numpy as np
import onnxruntime as ort
from PIL import Image


class FruitNet:
    def __init__(self, model_path):
        self.session = ort.InferenceSession(
            model_path,
            providers=["CPUExecutionProvider"]
        )

        self.input_name = self.session.get_inputs()[0].name

        self.labels = [
            "fresh apple",
            "fresh banana",
            "fresh orange",
            "rotten apple",
            "rotten banana",
            "rotten orange"
        ]

    def preprocess_image(self, img_file):
        image = Image.open(io.BytesIO(img_file)).convert("RGB")

        image = image.resize((160, 160))

        image_array = np.array(image).astype(np.float32)

        image_array = np.expand_dims(image_array, axis=0)

        return image_array

    def predict(self, img_file):
        input_tensor = self.preprocess_image(img_file)

        outputs = self.session.run(
            None,
            {
                self.input_name: input_tensor
            }
        )

        probabilities = outputs[0]

        predicted_index = int(np.argmax(probabilities, axis=-1)[0])

        confidence = float(np.max(probabilities) * 100)

        label = self.labels[predicted_index]

        percentage = f"{confidence:.1f}"

        return label, percentage