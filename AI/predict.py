import os
import json
import numpy as np
import tensorflow as tf
from tensorflow.keras.preprocessing import image

# ============================================================
# CONFIGURATION
# ============================================================

MODEL_PATH = "models/best_disease_model.keras"
MAPPING_PATH = "class_mapping.json"

IMAGE_SIZE = (224, 224)


# ============================================================
# LOAD MODEL
# ============================================================

print("Loading disease detection model...")

model = tf.keras.models.load_model(MODEL_PATH)

print("Model loaded successfully.")


# ============================================================
# LOAD CLASS NAMES
# ============================================================

def load_class_names():
    """
    Load class names from class_mapping.json if available.
    Otherwise use the class names stored in the training folder.
    """

    if os.path.exists(MAPPING_PATH):
        with open(MAPPING_PATH, "r", encoding="utf-8") as f:
            mapping = json.load(f)

        # Handle mapping in the form:
        # original_class -> final_class
        if isinstance(mapping, dict):
            class_names = sorted(set(mapping.values()))

            if len(class_names) == model.output_shape[-1]:
                return class_names

    # Fallback: read classes from training directory
    train_dir = "training/train"

    if os.path.exists(train_dir):
        class_names = sorted(
            [
                folder
                for folder in os.listdir(train_dir)
                if os.path.isdir(os.path.join(train_dir, folder))
            ]
        )

        if len(class_names) == model.output_shape[-1]:
            return class_names

    raise ValueError(
        "Could not determine class names. "
        "Check class_mapping.json or training/train."
    )


class_names = load_class_names()

print("Number of classes:", len(class_names))


# ============================================================
# PREDICTION FUNCTION
# ============================================================

def predict_disease(image_path):

    if not os.path.exists(image_path):
        print("\nImage not found:")
        print(image_path)
        return

    # Load image
    img = image.load_img(
        image_path,
        target_size=IMAGE_SIZE
    )

    # Convert image to array
    img_array = image.img_to_array(img)

    # Add batch dimension
    img_array = np.expand_dims(img_array, axis=0)

    # EfficientNet preprocessing
    img_array = tf.keras.applications.efficientnet.preprocess_input(
        img_array
    )

    # Prediction
    predictions = model.predict(
        img_array,
        verbose=0
    )

    probabilities = predictions[0]

    # Get highest probability
    predicted_index = np.argmax(probabilities)

    predicted_class = class_names[predicted_index]

    confidence = probabilities[predicted_index] * 100

    # ========================================================
    # DISPLAY RESULT
    # ========================================================

    print("\n" + "=" * 65)
    print("SMARTFARM CROP DISEASE DETECTION")
    print("=" * 65)

    print("Image       :", image_path)
    print("Prediction  :", predicted_class)
    print(f"Confidence  : {confidence:.2f}%")

    print("=" * 65)

    # Show top 5 predictions
    top_indices = np.argsort(probabilities)[-5:][::-1]

    print("\nTop 5 Predictions:")
    print("-" * 65)

    for rank, index in enumerate(top_indices, start=1):

        print(
            f"{rank}. {class_names[index]:50s} "
            f"{probabilities[index] * 100:.2f}%"
        )

    print("=" * 65)


# ============================================================
# MAIN
# ============================================================

if __name__ == "__main__":

    print("\nEnter the path of a crop image.")
    print("Example:")
    print(r"C:\Users\Pranoti\Desktop\tomato.jpg")

    image_path = input("\nImage path: ").strip().strip('"')

    predict_disease(image_path)