# SmartFarm Crop Recommendation ML service

1. Put the downloaded SF24 file here:
   `ML/data/Crop_recommendationV2.csv`
2. Create a Python virtual environment.
3. Install `requirements.txt`.
4. Run `python train_model.py`.
5. Run `uvicorn app:app --host 127.0.0.1 --port 8000`.

The training script uses only pre-planting features that can be supplied by a farmer/sensor. It does not use post-growth fields such as crop density, pest pressure or growth stage as model inputs.
