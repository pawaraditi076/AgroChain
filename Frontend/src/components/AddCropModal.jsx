import { useState } from "react";

import {
    FaTimes,
    FaPlus
} from "react-icons/fa";

import "../styles/cropModal.css";


function AddCropModal({
    closeModal,
    addCrop
}) {

    const [form, setForm] = useState({

        crop_name: "",
        category: "",
        quantity: "",
        price: "",
        unit: "Kg",
        description: "",
        image: ""

    });


    const handleChange = (e) => {

        const {
            name,
            value
        } = e.target;

        setForm({
            ...form,
            [name]: value
        });

    };


    const handleSubmit = (e) => {

        e.preventDefault();


        if (
            !form.crop_name ||
            !form.category ||
            !form.quantity ||
            !form.price
        ) {

            alert(
                "Please fill all required fields."
            );

            return;

        }


        addCrop({

            ...form,

            crop_id:
                Date.now(),

            quantity:
                Number(form.quantity),

            price:
                Number(form.price)

        });


        closeModal();

    };


    return (

        <div
            className="modal-overlay"
            onClick={closeModal}
        >

            <div
                className="crop-modal"
                onClick={(e) =>
                    e.stopPropagation()
                }
            >

                {/* Header */}

                <div className="modal-header">

                    <div>

                        <p>
                            FARMER MARKETPLACE
                        </p>

                        <h2>
                            Add New Crop
                        </h2>

                    </div>


                    <button
                        className="modal-close"
                        onClick={closeModal}
                    >
                        <FaTimes />
                    </button>

                </div>


                {/* Form */}

                <form
                    onSubmit={handleSubmit}
                    className="crop-form"
                >


                    {/* Crop Name */}

                    <div className="form-group">

                        <label>
                            Crop Name *
                        </label>

                        <input
                            type="text"
                            name="crop_name"
                            placeholder="e.g. Rice"
                            value={form.crop_name}
                            onChange={handleChange}
                        />

                    </div>


                    {/* Category */}

                    <div className="form-group">

                        <label>
                            Category *
                        </label>

                        <select
                            name="category"
                            value={form.category}
                            onChange={handleChange}
                        >

                            <option value="">
                                Select Category
                            </option>

                            <option value="Grains">
                                Grains
                            </option>

                            <option value="Vegetables">
                                Vegetables
                            </option>

                            <option value="Fruits">
                                Fruits
                            </option>

                            <option value="Pulses">
                                Pulses
                            </option>

                            <option value="Oilseeds">
                                Oilseeds
                            </option>

                            <option value="Cash Crops">
                                Cash Crops
                            </option>

                            <option value="Other">
                                Other
                            </option>

                        </select>

                    </div>


                    {/* Quantity + Unit */}

                    <div className="form-row">

                        <div className="form-group">

                            <label>
                                Quantity *
                            </label>

                            <input
                                type="number"
                                name="quantity"
                                min="0"
                                placeholder="200"
                                value={form.quantity}
                                onChange={handleChange}
                            />

                        </div>


                        <div className="form-group">

                            <label>
                                Unit
                            </label>

                            <select
                                name="unit"
                                value={form.unit}
                                onChange={handleChange}
                            >

                                <option value="Kg">
                                    Kg
                                </option>

                                <option value="Quintal">
                                    Quintal
                                </option>

                                <option value="Ton">
                                    Ton
                                </option>

                            </select>

                        </div>

                    </div>


                    {/* Price */}

                    <div className="form-group">

                        <label>
                            Price per Unit *
                        </label>

                        <div className="price-input">

                            <span>
                                ₹
                            </span>

                            <input
                                type="number"
                                name="price"
                                min="0"
                                placeholder="60"
                                value={form.price}
                                onChange={handleChange}
                            />

                        </div>

                    </div>


                    {/* Description */}

                    <div className="form-group">

                        <label>
                            Description
                        </label>

                        <textarea
                            name="description"
                            rows="3"
                            placeholder="Describe your crop..."
                            value={form.description}
                            onChange={handleChange}
                        />

                    </div>


                    {/* Image */}

                    <div className="form-group">

                        <label>
                            Crop Image
                        </label>

                        <input
                            type="text"
                            name="image"
                            placeholder="Image URL (optional)"
                            value={form.image}
                            onChange={handleChange}
                        />

                    </div>


                    {/* Buttons */}

                    <div className="modal-actions">

                        <button
                            type="button"
                            className="cancel-btn"
                            onClick={closeModal}
                        >
                            Cancel
                        </button>


                        <button
                            type="submit"
                            className="save-crop-btn"
                        >

                            <FaPlus />

                            Add Crop

                        </button>

                    </div>

                </form>

            </div>

        </div>

    );
}

export default AddCropModal;