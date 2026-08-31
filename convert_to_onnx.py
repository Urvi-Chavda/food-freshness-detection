import tensorflow as tf
import tf2onnx
import onnx

MODEL_PATH = "config/fruit_classifier_v3_transfer_learning.h5"
OUTPUT_PATH = "config/fruit_classifier_v3_transfer_learning.onnx"

model = tf.keras.models.load_model(MODEL_PATH)

input_signature = [
    tf.TensorSpec(
        shape=[None, 160, 160, 3],
        dtype=tf.float32,
        name="input"
    )
]

onnx_model, _ = tf2onnx.convert.from_keras(
    model,
    input_signature=input_signature,
    opset=13
)

onnx.save(onnx_model, OUTPUT_PATH)

print("ONNX model created successfully:")
print(OUTPUT_PATH)