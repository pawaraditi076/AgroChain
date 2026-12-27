import os
import shutil
import random

# ============================================================
# CONFIGURATION
# ============================================================

SOURCE_DIR = os.path.join("dataset", "Dataset_disease_detection")
OUTPUT_DIR = "training"

TRAIN_RATIO = 0.70
VAL_RATIO = 0.15
TEST_RATIO = 0.15

RANDOM_SEED = 42

# ============================================================
# CHECK RATIOS
# ============================================================

if abs(TRAIN_RATIO + VAL_RATIO + TEST_RATIO - 1.0) > 0.001:
    raise ValueError("Train, validation and test ratios must add up to 1.0")

# ============================================================
# SET RANDOM SEED
# ============================================================

random.seed(RANDOM_SEED)

# ============================================================
# CHECK SOURCE DATASET
# ============================================================

if not os.path.exists(SOURCE_DIR):
    raise FileNotFoundError(
        f"Dataset not found:\n{os.path.abspath(SOURCE_DIR)}"
    )

# ============================================================
# CREATE OUTPUT DIRECTORIES
# ============================================================

train_dir = os.path.join(OUTPUT_DIR, "train")
val_dir = os.path.join(OUTPUT_DIR, "validation")
test_dir = os.path.join(OUTPUT_DIR, "test")

for directory in [train_dir, val_dir, test_dir]:
    os.makedirs(directory, exist_ok=True)

# ============================================================
# GET CLASSES
# ============================================================

classes = [
    folder for folder in os.listdir(SOURCE_DIR)
    if os.path.isdir(os.path.join(SOURCE_DIR, folder))
]

classes.sort()

print("=" * 70)
print("DATASET SPLITTING")
print("=" * 70)

print(f"Source dataset : {os.path.abspath(SOURCE_DIR)}")
print(f"Total classes  : {len(classes)}")
print(f"Train ratio    : {TRAIN_RATIO}")
print(f"Validation     : {VAL_RATIO}")
print(f"Test ratio     : {TEST_RATIO}")
print("=" * 70)

# ============================================================
# PROCESS EACH CLASS
# ============================================================

total_train = 0
total_val = 0
total_test = 0

for index, class_name in enumerate(classes, start=1):

    source_class_dir = os.path.join(SOURCE_DIR, class_name)

    # Only image files
    images = [
        file for file in os.listdir(source_class_dir)
        if file.lower().endswith(
            (".jpg", ".jpeg", ".png", ".bmp", ".webp")
        )
    ]

    # Shuffle images
    random.shuffle(images)

    total_images = len(images)

    # Calculate split sizes
    train_count = int(total_images * TRAIN_RATIO)
    val_count = int(total_images * VAL_RATIO)

    # Remaining images go to test
    test_count = total_images - train_count - val_count

    # Create class directories
    train_class_dir = os.path.join(train_dir, class_name)
    val_class_dir = os.path.join(val_dir, class_name)
    test_class_dir = os.path.join(test_dir, class_name)

    os.makedirs(train_class_dir, exist_ok=True)
    os.makedirs(val_class_dir, exist_ok=True)
    os.makedirs(test_class_dir, exist_ok=True)

    # --------------------------------------------------------
    # Split images
    # --------------------------------------------------------

    train_images = images[:train_count]

    val_images = images[
        train_count:train_count + val_count
    ]

    test_images = images[
        train_count + val_count:
    ]

    # --------------------------------------------------------
    # Copy images
    # --------------------------------------------------------

    for image in train_images:
        shutil.copy2(
            os.path.join(source_class_dir, image),
            os.path.join(train_class_dir, image)
        )

    for image in val_images:
        shutil.copy2(
            os.path.join(source_class_dir, image),
            os.path.join(val_class_dir, image)
        )

    for image in test_images:
        shutil.copy2(
            os.path.join(source_class_dir, image),
            os.path.join(test_class_dir, image)
        )

    total_train += len(train_images)
    total_val += len(val_images)
    total_test += len(test_images)

    print(
        f"[{index:02d}/{len(classes)}] "
        f"{class_name} : "
        f"{total_images} → "
        f"Train {len(train_images)}, "
        f"Val {len(val_images)}, "
        f"Test {len(test_images)}"
    )

# ============================================================
# FINAL SUMMARY
# ============================================================

print()
print("=" * 70)
print("DATASET SPLIT COMPLETED")
print("=" * 70)

print(f"Total classes : {len(classes)}")
print(f"Total images  : {total_train + total_val + total_test}")

print()
print(f"Training      : {total_train}")
print(f"Validation    : {total_val}")
print(f"Testing       : {total_test}")

print()
print("Output:")
print(f"  {train_dir}")
print(f"  {val_dir}")
print(f"  {test_dir}")

print("=" * 70)
print("IMPORTANT: Original dataset was NOT modified.")
print("=" * 70)