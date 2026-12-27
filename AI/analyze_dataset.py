import os
from PIL import Image

# ============================================================
# CHANGE ONLY THIS PATH
# ============================================================

DATASET_PATH = r"C:\Users\Pranoti\Downloads\Crop Diseases Dataset\Crop Diseases\Crop___Disease\Dataset_disase detection"


# Supported image formats
VALID_EXTENSIONS = (
    ".jpg",
    ".jpeg",
    ".png",
    ".bmp",
    ".webp"
)

class_counts = {}
invalid_images = []

print("\n" + "=" * 70)
print("CROP DISEASE DATASET ANALYSIS")
print("=" * 70)


# ============================================================
# READ ALL CLASS FOLDERS
# ============================================================

for class_name in sorted(os.listdir(DATASET_PATH)):

    class_path = os.path.join(DATASET_PATH, class_name)

    # Ignore files
    if not os.path.isdir(class_path):
        continue

    count = 0

    for file_name in os.listdir(class_path):

        file_path = os.path.join(class_path, file_name)

        if file_name.lower().endswith(VALID_EXTENSIONS):

            try:
                with Image.open(file_path) as img:
                    img.verify()

                count += 1

            except Exception:
                invalid_images.append(file_path)

    class_counts[class_name] = count


# ============================================================
# BASIC INFORMATION
# ============================================================

total_classes = len(class_counts)
total_images = sum(class_counts.values())

print(f"\nTotal Classes : {total_classes}")
print(f"Total Images  : {total_images}")


# ============================================================
# IMAGES PER CLASS
# ============================================================

print("\n" + "=" * 70)
print("IMAGES PER CLASS")
print("=" * 70)

for class_name, count in class_counts.items():

    print(f"{class_name:55} : {count}")


# ============================================================
# STATISTICS
# ============================================================

if class_counts:

    counts = list(class_counts.values())

    print("\n" + "=" * 70)
    print("DATASET STATISTICS")
    print("=" * 70)

    print(f"Minimum images in a class : {min(counts)}")
    print(f"Maximum images in a class : {max(counts)}")
    print(f"Average images per class  : {sum(counts) / len(counts):.2f}")


# ============================================================
# SMALL CLASSES
# ============================================================

print("\n" + "=" * 70)
print("CLASSES WITH FEWER THAN 100 IMAGES")
print("=" * 70)

small_classes = []

for class_name, count in class_counts.items():

    if count < 100:

        small_classes.append((class_name, count))
        print(f"{class_name:55} : {count}")


if not small_classes:
    print("No class has fewer than 100 images.")


# ============================================================
# INVALID IMAGES
# ============================================================

print("\n" + "=" * 70)
print("INVALID / CORRUPTED IMAGES")
print("=" * 70)

if invalid_images:

    print(f"Total invalid images: {len(invalid_images)}\n")

    for image in invalid_images:
        print(image)

else:

    print("No invalid/corrupted images found.")


# ============================================================
# FINAL
# ============================================================

print("\n" + "=" * 70)
print("ANALYSIS COMPLETED")
print("=" * 70)