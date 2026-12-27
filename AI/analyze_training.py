import os

# ============================================================
# CONFIGURATION
# ============================================================

TRAIN_DIR = os.path.join("training", "train")

# ============================================================
# CHECK TRAINING DIRECTORY
# ============================================================

if not os.path.exists(TRAIN_DIR):
    raise FileNotFoundError(
        f"Training directory not found:\n{os.path.abspath(TRAIN_DIR)}"
    )

# ============================================================
# GET CLASSES
# ============================================================

classes = [
    folder for folder in os.listdir(TRAIN_DIR)
    if os.path.isdir(os.path.join(TRAIN_DIR, folder))
]

classes.sort()

# ============================================================
# ANALYZE TRAINING DATA
# ============================================================

class_counts = {}

total_images = 0

for class_name in classes:

    class_dir = os.path.join(TRAIN_DIR, class_name)

    images = [
        file for file in os.listdir(class_dir)
        if file.lower().endswith(
            (".jpg", ".jpeg", ".png", ".bmp", ".webp")
        )
    ]

    count = len(images)

    class_counts[class_name] = count
    total_images += count

# ============================================================
# SORT BY IMAGE COUNT
# ============================================================

sorted_classes = sorted(
    class_counts.items(),
    key=lambda x: x[1]
)

# ============================================================
# STATISTICS
# ============================================================

minimum = min(class_counts.values())
maximum = max(class_counts.values())
average = total_images / len(classes)

# ============================================================
# OUTPUT
# ============================================================

print()
print("=" * 75)
print("TRAINING DATASET ANALYSIS")
print("=" * 75)

print()
print(f"Total classes  : {len(classes)}")
print(f"Total images   : {total_images}")
print()

print("=" * 75)
print("IMAGES PER CLASS - LOWEST TO HIGHEST")
print("=" * 75)

for class_name, count in sorted_classes:
    print(f"{class_name:<60} : {count}")

print()
print("=" * 75)
print("TRAINING DATASET STATISTICS")
print("=" * 75)

print(f"Minimum images/class : {minimum}")
print(f"Maximum images/class : {maximum}")
print(f"Average images/class : {average:.2f}")

# ============================================================
# DISTRIBUTION
# ============================================================

print()
print("=" * 75)
print("CLASS DISTRIBUTION")
print("=" * 75)

ranges = [
    (0, 99, "1 - 99"),
    (100, 199, "100 - 199"),
    (200, 299, "200 - 299"),
    (300, 399, "300 - 399"),
    (400, 499, "400 - 499"),
    (500, 999, "500 - 999"),
    (1000, 1999, "1000 - 1999"),
    (2000, 4999, "2000 - 4999"),
    (5000, 9999, "5000 - 9999"),
    (10000, float("inf"), "10000+")
]

for low, high, label in ranges:

    count = sum(
        1 for value in class_counts.values()
        if low <= value <= high
    )

    print(f"{label:<20} : {count} classes")

# ============================================================
# VERY SMALL CLASSES
# ============================================================

print()
print("=" * 75)
print("CLASSES WITH FEWER THAN 200 TRAINING IMAGES")
print("=" * 75)

small_classes = [
    (name, count)
    for name, count in sorted_classes
    if count < 200
]

if small_classes:

    for name, count in small_classes:
        print(f"{name:<60} : {count}")

else:
    print("No classes have fewer than 200 images.")

# ============================================================
# VERY LARGE CLASSES
# ============================================================

print()
print("=" * 75)
print("CLASSES WITH MORE THAN 1000 TRAINING IMAGES")
print("=" * 75)

large_classes = [
    (name, count)
    for name, count in sorted_classes
    if count > 1000
]

if large_classes:

    for name, count in large_classes:
        print(f"{name:<60} : {count}")

else:
    print("No classes have more than 1000 images.")

print()
print("=" * 75)
print("ANALYSIS COMPLETED")
print("=" * 75)