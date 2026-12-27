import os
import json
import numpy as np
import tensorflow as tf

from flask import Flask, request, jsonify
from flask_cors import CORS
from tensorflow.keras.preprocessing import image


# ============================================================
# BASE DIRECTORY
# ============================================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


# ============================================================
# CONFIGURATION
# ============================================================

MODEL_PATH = os.path.join(
    BASE_DIR,
    "models",
    "best_disease_model.keras"
)

CLASS_MAPPING_PATH = os.path.join(
    BASE_DIR,
    "class_mapping.json"
)

IMAGE_SIZE = (224, 224)

UPLOAD_FOLDER = os.path.join(
    BASE_DIR,
    "uploads"
)

os.makedirs(UPLOAD_FOLDER, exist_ok=True)


# ============================================================
# FLASK APP
# ============================================================

app = Flask(__name__)

CORS(app)

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER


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

    if not os.path.exists(CLASS_MAPPING_PATH):

        raise FileNotFoundError(
            "class_mapping.json not found."
        )

    with open(
        CLASS_MAPPING_PATH,
        "r",
        encoding="utf-8"
    ) as f:

        mapping = json.load(f)


    # class_mapping.json contains mappings like:
    #
    # {
    #     "Algal Leaf Spot (Jackfruit)": "Algal Leaf Spot (Jackfruit)",
    #     "Anthracnose (Mango)": "Anthracnose (Mango)",
    #     "Aphids (Cotton)": "Aphids (Cotton)",
    #     ...
    # }

    class_names = list(mapping.keys())


    # --------------------------------------------------------
    # CHECK CLASS COUNT
    # --------------------------------------------------------

    model_classes = model.output_shape[-1]

    if len(class_names) != model_classes:

        raise ValueError(
            f"Class count mismatch. "
            f"Model has {model_classes} outputs, "
            f"but class_mapping.json has "
            f"{len(class_names)} classes."
        )


    return class_names


# Load class names

class_names = load_class_names()

print("Number of classes:", len(class_names))


# ============================================================
# HEALTH CHECK
# ============================================================

@app.route("/", methods=["GET"])
def home():

    return jsonify({

        "message":
            "SmartFarm Crop Disease Detection API",

        "status":
            "running",

        "classes":
            len(class_names)

    })


# ============================================================
# DISEASE PREDICTION
# ============================================================

@app.route("/predict", methods=["POST"])
def predict():

    try:

        # ----------------------------------------------------
        # CHECK IMAGE
        # ----------------------------------------------------

        if "image" not in request.files:

            return jsonify({

                "success": False,

                "error":
                    "No image uploaded."

            }), 400


        uploaded_file = request.files["image"]


        if uploaded_file.filename == "":

            return jsonify({

                "success": False,

                "error":
                    "No image selected."

            }), 400


        # ----------------------------------------------------
        # SAVE IMAGE
        # ----------------------------------------------------

        filename = uploaded_file.filename

        image_path = os.path.join(
            app.config["UPLOAD_FOLDER"],
            filename
        )

        uploaded_file.save(image_path)


        # ----------------------------------------------------
        # LOAD IMAGE
        # ----------------------------------------------------

        img = image.load_img(

            image_path,

            target_size=IMAGE_SIZE
        )


        img_array = image.img_to_array(img)


        img_array = np.expand_dims(

            img_array,

            axis=0
        )


        # ----------------------------------------------------
        # PREPROCESS IMAGE
        # ----------------------------------------------------

        img_array = (
            tf.keras.applications.efficientnet
            .preprocess_input(img_array)
        )


        # ----------------------------------------------------
        # PREDICTION
        # ----------------------------------------------------

        predictions = model.predict(

            img_array,

            verbose=0
        )[0]


        # ----------------------------------------------------
        # GET PREDICTED CLASS
        # ----------------------------------------------------

        predicted_index = int(
            np.argmax(predictions)
        )


        predicted_class = (
            class_names[predicted_index]
        )


        confidence = float(
            predictions[predicted_index] * 100
        )


        # ----------------------------------------------------
        # TOP 5 PREDICTIONS
        # ----------------------------------------------------

        top_indices = np.argsort(
            predictions
        )[-5:][::-1]


        top_predictions = []


        for index in top_indices:

            top_predictions.append({

                "disease":
                    class_names[int(index)],

                "confidence":
                    round(
                        float(
                            predictions[index] * 100
                        ),
                        2
                    )

            })


        # ----------------------------------------------------
        # RESPONSE
        # ----------------------------------------------------

        return jsonify({

            "success": True,

            "prediction": {

                "disease":
                    predicted_class,

                "confidence":
                    round(
                        confidence,
                        2
                    )

            },

            "top_predictions":
                top_predictions

        })


    except Exception as e:

        return jsonify({

            "success": False,

            "error":
                str(e)

        }), 500


# ============================================================
# RUN SERVER
# ============================================================

if __name__ == "__main__":

    print("\n" + "=" * 60)

    print(
        "SMARTFARM DISEASE DETECTION API"
    )

    print("=" * 60)

    print(
        "Model classes :",
        len(class_names)
    )

    print(
        "Server        :",
        "http://127.0.0.1:5001"
    )

    print("=" * 60)


    app.run(

        host="0.0.0.0",

        port=5001,

        debug=True

    )

    