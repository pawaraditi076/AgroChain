import {
    FaEdit,
    FaTrash
} from "react-icons/fa";

import "../styles/cropCard.css";


function CropCard({
    crop,
    onEdit,
    onDelete
}) {

    return (

        <div className="crop-card">

            {/* Crop Image */}

            <div className="crop-image">

                {crop.image ? (

                    <img
                        src={
                            crop.image
                                ? `http://localhost:5000${crop.image}`
                                : "/default-crop.png"
                        }
                        alt={crop.crop_name}
                        onError={(e) => {
                        e.target.src = "/default-crop.png";
                    }}
                    />

                ) : (

                    <div className="crop-placeholder">
                        🌾
                    </div>

                )}

            </div>


            {/* Crop Content */}

            <div className="crop-content">

                {/* Title */}

                <div className="crop-title-row">

                    <div>

                        <h3>
                            {crop.crop_name}
                        </h3>

                        <span className="crop-category">
                            {crop.category}
                        </span>

                    </div>


                    {/* DATABASE STATUS */}

                    <span
                        className={
                            `crop-status ${
                                crop.status || "active"
                            }`
                        }
                    >

                        {
                            crop.status
                                ? crop.status
                                    .charAt(0)
                                    .toUpperCase() +
                                  crop.status.slice(1)
                                : "Active"
                        }

                    </span>

                </div>


                {/* Details */}

                <div className="crop-details">

                    <div>
                        <span>Available</span>
                        <strong>
                            {crop.quantity} {crop.unit}
                        </strong>
                    </div>


                    <div>

                        <span>
                            Price
                        </span>

                        <strong>
                            ₹{crop.price}/{crop.unit}
                        </strong>

                    </div>

                </div>


                {/* Description */}

                <p className="crop-description">

                    {crop.description ||
                        "No description available."}

                </p>


                {/* Buttons */}

                <div className="crop-actions">

                    <button
                        className="edit-crop-btn"
                        onClick={() =>
                            onEdit(crop)
                        }
                    >

                        <FaEdit />

                        Edit

                    </button>


                    <button
                        className="delete-crop-btn"
                        onClick={() =>
                            onDelete(
                                crop.crop_id
                            )
                        }
                    >

                        <FaTrash />

                        Delete

                    </button>

                </div>

            </div>

        </div>

    );

}


export default CropCard;