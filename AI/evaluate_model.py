import os
import json
import numpy as np
import tensorflow as tf

from sklearn.metrics import (
    classification_report,
    confusion_matrix
)

import matplotlib.pyplot as plt


# ============================================================
# CONFIGURATION
# ============================================================

TEST_DIR = os.path.join("training", "test")

MODEL_PATH = os.path.join(
    "models",
    "best_disease_model.keras"
)

CLASS_NAMES_PATH = os.path.join(
    "models",
    "class_names.json"
)

EVALUATION_DIR = "evaluation"

IMAGE_SIZE = (224, 224)
BATCH_SIZE = 16


# ============================================================
# CREATE EVALUATION DIRECTORY
# ============================================================

os.makedirs(EVALUATION_DIR, exist_ok=True)


# ============================================================
# CHECK FILES
# ============================================================

print("=" * 75)
print("CHECKING FILES")
print("=" * 75)

if not os.path.exists(TEST_DIR):
    raise FileNotFoundError(
        f"Test directory not found:\n{os.path.abspath(TEST_DIR)}"
    )

if not os.path.exists(MODEL_PATH):
    raise FileNotFoundError(
        f"Model not found:\n{os.path.abspath(MODEL_PATH)}"
    )

if not os.path.exists(CLASS_NAMES_PATH):
    raise FileNotFoundError(
        f"Class names file not found:\n{os.path.abspath(CLASS_NAMES_PATH)}"
    )

print("Test dataset       : FOUND")
print("Best model         : FOUND")
print("Class names        : FOUND")


# ============================================================
# LOAD CLASS NAMES
# ============================================================

with open(
    CLASS_NAMES_PATH,
    "r",
    encoding="utf-8"
) as file:

    class_names = json.load(file)


NUM_CLASSES = len(class_names)

print()
print("=" * 75)
print("CLASS INFORMATION")
print("=" * 75)

print(f"Number of classes : {NUM_CLASSES}")


# ============================================================
# LOAD TEST DATASET
# ============================================================

print()
print("=" * 75)
print("LOADING TEST DATASET")
print("=" * 75)

test_ds = tf.keras.utils.image_dataset_from_directory(
    TEST_DIR,
    image_size=IMAGE_SIZE,
    batch_size=BATCH_SIZE,
    shuffle=False,
    label_mode="int"
)

print()
print(f"Test batches loaded successfully.")


# ============================================================
# LOAD MODEL
# ============================================================

print()
print("=" * 75)
print("LOADING BEST MODEL")
print("=" * 75)

model = tf.keras.models.load_model(
    MODEL_PATH
)

print("Best disease detection model loaded successfully.")


# ============================================================
# MODEL EVALUATION
# ============================================================

print()
print("=" * 75)
print("EVALUATING MODEL ON UNSEEN TEST DATA")
print("=" * 75)

test_loss, test_accuracy = model.evaluate(
    test_ds,
    verbose=1
)

print()
print("=" * 75)
print("TEST RESULTS")
print("=" * 75)

print(
    f"Test Loss     : {test_loss:.4f}"
)

print(
    f"Test Accuracy : {test_accuracy * 100:.2f}%"
)


# ============================================================
# GET TRUE LABELS AND PREDICTIONS
# ============================================================

print()
print("=" * 75)
print("GENERATING PREDICTIONS")
print("=" * 75)

true_labels = []
predicted_labels = []

for images, labels in test_ds:

    predictions = model.predict(
        images,
        verbose=0
    )

    predicted = np.argmax(
        predictions,
        axis=1
    )

    true_labels.extend(
        labels.numpy()
    )

    predicted_labels.extend(
        predicted
    )


true_labels = np.array(true_labels)
predicted_labels = np.array(predicted_labels)


# ============================================================
# CLASSIFICATION REPORT
# ============================================================

print()
print("=" * 75)
print("CLASSIFICATION REPORT")
print("=" * 75)

report = classification_report(
    true_labels,
    predicted_labels,
    labels=np.arange(NUM_CLASSES),
    target_names=class_names,
    digits=4,
    zero_division=0
)

print(report)


# ============================================================
# SAVE CLASSIFICATION REPORT
# ============================================================

report_path = os.path.join(
    EVALUATION_DIR,
    "classification_report.txt"
)

with open(
    report_path,
    "w",
    encoding="utf-8"
) as file:

    file.write(
        "SMARTFARM CROP DISEASE DETECTION\n"
    )

    file.write(
        "=" * 75 + "\n"
    )

    file.write(
        f"Number of classes : {NUM_CLASSES}\n"
    )

    file.write(
        f"Test accuracy     : {test_accuracy * 100:.2f}%\n"
    )

    file.write(
        f"Test loss         : {test_loss:.4f}\n"
    )

    file.write(
        "=" * 75 + "\n\n"
    )

    file.write(report)


print(
    f"Classification report saved to:\n"
    f"{report_path}"
)


# ============================================================
# CONFUSION MATRIX
# ============================================================

print()
print("=" * 75)
print("CREATING CONFUSION MATRIX")
print("=" * 75)

cm = confusion_matrix(
    true_labels,
    predicted_labels,
    labels=np.arange(NUM_CLASSES)
)

plt.figure(
    figsize=(24, 20)
)

plt.imshow(
    cm,
    interpolation="nearest"
)

plt.title(
    "SmartFarm - Crop Disease Detection Confusion Matrix"
)

plt.xlabel(
    "Predicted Class"
)

plt.ylabel(
    "True Class"
)

plt.colorbar()

plt.xticks(
    np.arange(NUM_CLASSES),
    class_names,
    rotation=90,
    fontsize=6
)

plt.yticks(
    np.arange(NUM_CLASSES),
    class_names,
    fontsize=6
)

plt.tight_layout()


confusion_matrix_path = os.path.join(
    EVALUATION_DIR,
    "confusion_matrix.png"
)

plt.savefig(
    confusion_matrix_path,
    dpi=200,
    bbox_inches="tight"
)

plt.close()

print(
    f"Confusion matrix saved to:\n"
    f"{confusion_matrix_path}"
)


# ============================================================
# SAVE TEST RESULTS
# ============================================================

results = {
    "number_of_classes": NUM_CLASSES,
    "test_loss": float(test_loss),
    "test_accuracy": float(test_accuracy),
    "test_accuracy_percentage": float(
        test_accuracy * 100
    ),
    "test_images": int(len(true_labels))
}

results_path = os.path.join(
    EVALUATION_DIR,
    "test_results.json"
)

with open(
    results_path,
    "w",
    encoding="utf-8"
) as file:

    json.dump(
        results,
        file,
        indent=4
    )


# ============================================================
# FINAL SUMMARY
# ============================================================

print()
print("=" * 75)
print("EVALUATION COMPLETED")
print("=" * 75)

print(
    f"Test images     : {len(true_labels)}"
)

print(
    f"Test accuracy   : {test_accuracy * 100:.2f}%"
)

print(
    f"Test loss       : {test_loss:.4f}"
)

print()
print("Generated files:")
print(
    f"  {report_path}"
)

print(
    f"  {confusion_matrix_path}"
)

print(
    f"  {results_path}"
)

print("=" * 75)