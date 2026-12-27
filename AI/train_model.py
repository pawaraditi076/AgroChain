import os
import json
import numpy as np
import tensorflow as tf

from tensorflow.keras import layers, models
from tensorflow.keras.applications import EfficientNetB0
from tensorflow.keras.callbacks import (
    EarlyStopping,
    ReduceLROnPlateau,
    ModelCheckpoint
)

# ============================================================
# CONFIGURATION
# ============================================================

TRAIN_DIR = os.path.join("training", "train")
VAL_DIR = os.path.join("training", "validation")

MODEL_DIR = "models"
EVALUATION_DIR = "evaluation"

IMAGE_SIZE = (224, 224)
BATCH_SIZE = 16

# Initial training
EPOCHS = 15

RANDOM_SEED = 42

# ============================================================
# CREATE DIRECTORIES
# ============================================================

os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(EVALUATION_DIR, exist_ok=True)

# ============================================================
# CHECK DIRECTORIES
# ============================================================

if not os.path.exists(TRAIN_DIR):
    raise FileNotFoundError(
        f"Training directory not found:\n{os.path.abspath(TRAIN_DIR)}"
    )

if not os.path.exists(VAL_DIR):
    raise FileNotFoundError(
        f"Validation directory not found:\n{os.path.abspath(VAL_DIR)}"
    )

# ============================================================
# LOAD TRAINING DATA
# ============================================================

print("=" * 75)
print("LOADING TRAINING DATA")
print("=" * 75)

train_ds = tf.keras.utils.image_dataset_from_directory(
    TRAIN_DIR,
    image_size=IMAGE_SIZE,
    batch_size=BATCH_SIZE,
    shuffle=True,
    seed=RANDOM_SEED,
    label_mode="int"
)

# ============================================================
# LOAD VALIDATION DATA
# ============================================================

print()
print("=" * 75)
print("LOADING VALIDATION DATA")
print("=" * 75)

val_ds = tf.keras.utils.image_dataset_from_directory(
    VAL_DIR,
    image_size=IMAGE_SIZE,
    batch_size=BATCH_SIZE,
    shuffle=False,
    label_mode="int"
)

# ============================================================
# CLASS INFORMATION
# ============================================================

class_names = train_ds.class_names
NUM_CLASSES = len(class_names)

print()
print("=" * 75)
print("DATASET INFORMATION")
print("=" * 75)

print(f"Number of classes : {NUM_CLASSES}")
print(f"Image size        : {IMAGE_SIZE}")
print(f"Batch size        : {BATCH_SIZE}")

if NUM_CLASSES != 91:
    print()
    print("WARNING:")
    print(f"Expected 91 classes, but found {NUM_CLASSES}.")

# ============================================================
# SAVE CLASS NAMES
# ============================================================

class_names_path = os.path.join(
    MODEL_DIR,
    "class_names.json"
)

with open(class_names_path, "w", encoding="utf-8") as file:
    json.dump(
        class_names,
        file,
        indent=4,
        ensure_ascii=False
    )

print(f"Class names saved to: {class_names_path}")

# ============================================================
# CALCULATE CLASS WEIGHTS
# ============================================================

print()
print("=" * 75)
print("CALCULATING CLASS WEIGHTS")
print("=" * 75)

class_counts = np.zeros(NUM_CLASSES, dtype=np.int64)

for images, labels in train_ds:
    labels_numpy = labels.numpy()

    for label in labels_numpy:
        class_counts[label] += 1

total_training_images = np.sum(class_counts)

class_weights = {}

for class_index in range(NUM_CLASSES):

    count = class_counts[class_index]

    if count > 0:
        weight = total_training_images / (
            NUM_CLASSES * count
        )
    else:
        weight = 1.0

    class_weights[class_index] = float(weight)

    print(
        f"{class_index:02d} | "
        f"{class_names[class_index]:55} | "
        f"Images: {count:5d} | "
        f"Weight: {weight:.4f}"
    )

# ============================================================
# SAVE CLASS WEIGHTS
# ============================================================

class_weights_path = os.path.join(
    MODEL_DIR,
    "class_weights.json"
)

with open(class_weights_path, "w", encoding="utf-8") as file:
    json.dump(
        {
            str(k): v
            for k, v in class_weights.items()
        },
        file,
        indent=4
    )

print()
print(f"Class weights saved to: {class_weights_path}")

# ============================================================
# DATA AUGMENTATION
# ============================================================

data_augmentation = tf.keras.Sequential(
    [
        layers.RandomFlip("horizontal"),
        layers.RandomRotation(0.10),
        layers.RandomZoom(0.10),
        layers.RandomContrast(0.10),
    ],
    name="data_augmentation"
)

# ============================================================
# PREFETCH DATA
# ============================================================

AUTOTUNE = tf.data.AUTOTUNE

train_ds = train_ds.prefetch(AUTOTUNE)
val_ds = val_ds.prefetch(AUTOTUNE)

# ============================================================
# LOAD EFFICIENTNETB0
# ============================================================

print()
print("=" * 75)
print("LOADING EFFICIENTNETB0")
print("=" * 75)

base_model = EfficientNetB0(
    include_top=False,
    weights="imagenet",
    input_shape=(224, 224, 3)
)

# Freeze pretrained layers
base_model.trainable = False

print("EfficientNetB0 loaded successfully.")
print("Pretrained layers are frozen for initial training.")

# ============================================================
# BUILD MODEL
# ============================================================

inputs = layers.Input(
    shape=(224, 224, 3),
    name="image_input"
)

x = data_augmentation(inputs)

x = base_model(
    x,
    training=False
)

x = layers.GlobalAveragePooling2D()(x)

x = layers.Dropout(
    0.30
)(x)

outputs = layers.Dense(
    NUM_CLASSES,
    activation="softmax",
    name="disease_output"
)(x)

model = models.Model(
    inputs=inputs,
    outputs=outputs,
    name="SmartFarm_Disease_Detection"
)

# ============================================================
# COMPILE MODEL
# ============================================================

model.compile(
    optimizer=tf.keras.optimizers.Adam(
        learning_rate=0.001
    ),
    loss="sparse_categorical_crossentropy",
    metrics=[
        "accuracy"
    ]
)

# ============================================================
# MODEL SUMMARY
# ============================================================

print()
print("=" * 75)
print("MODEL SUMMARY")
print("=" * 75)

model.summary()

# ============================================================
# CALLBACKS
# ============================================================

best_model_path = os.path.join(
    MODEL_DIR,
    "best_disease_model.keras"
)

final_model_path = os.path.join(
    MODEL_DIR,
    "final_disease_model.keras"
)

checkpoint = ModelCheckpoint(
    filepath=best_model_path,
    monitor="val_accuracy",
    save_best_only=True,
    mode="max",
    verbose=1
)

early_stopping = EarlyStopping(
    monitor="val_loss",
    patience=4,
    restore_best_weights=True,
    verbose=1
)

reduce_lr = ReduceLROnPlateau(
    monitor="val_loss",
    factor=0.3,
    patience=2,
    min_lr=1e-6,
    verbose=1
)

# ============================================================
# TRAIN MODEL
# ============================================================

print()
print("=" * 75)
print("STARTING FINAL INITIAL TRAINING")
print("=" * 75)

print()
print(f"Epochs      : {EPOCHS}")
print(f"Batch size  : {BATCH_SIZE}")
print(f"Classes     : {NUM_CLASSES}")
print("Class weights: ENABLED")
print("Augmentation: ENABLED")
print()

history = model.fit(
    train_ds,
    validation_data=val_ds,
    epochs=EPOCHS,
    class_weight=class_weights,
    callbacks=[
        checkpoint,
        early_stopping,
        reduce_lr
    ]
)

# ============================================================
# SAVE FINAL MODEL
# ============================================================

model.save(final_model_path)

print()
print("=" * 75)
print("TRAINING COMPLETED")
print("=" * 75)

print(f"Best model  : {best_model_path}")
print(f"Final model : {final_model_path}")

# ============================================================
# SAVE TRAINING HISTORY
# ============================================================

history_path = os.path.join(
    EVALUATION_DIR,
    "training_history.json"
)

with open(history_path, "w") as file:
    json.dump(
        {
            key: [float(value) for value in values]
            for key, values in history.history.items()
        },
        file,
        indent=4
    )

print(f"Training history: {history_path}")

# ============================================================
# BEST ACCURACY
# ============================================================

best_train_accuracy = max(
    history.history["accuracy"]
)

best_val_accuracy = max(
    history.history["val_accuracy"]
)

print()
print("=" * 75)
print("TRAINING RESULTS")
print("=" * 75)

print(
    f"Best training accuracy   : "
    f"{best_train_accuracy * 100:.2f}%"
)

print(
    f"Best validation accuracy : "
    f"{best_val_accuracy * 100:.2f}%"
)

print("=" * 75)