import { useEffect, useState } from "react";

import {
    FaTimes,
    FaSave
} from "react-icons/fa";

import "../styles/cropModal.css";


function EditCropModal({
    crop,
    closeModal,
    updateCrop
}) {

    const [form, setForm] = useState(crop);


    useEffect(() => {

        setForm(crop);

    }, [crop]);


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


        updateCrop({

            ...form,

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

                <div className="modal-header">

                    <div>

                        <p>
                            FARMER MARKETPLACE
                        </p>

                        <h2>
                            Edit Crop
                        </h2>

                    </div>


                    <button
                        className="modal-close"
                        onClick={closeModal}
                    >
                        <FaTimes />
                    </button>

                </div>


                <form
                    onSubmit={handleSubmit}
                    className="crop-form"
                >

                    <div className="form-group">

                        <label>
                            Crop Name *
                        </label>

                        <input
                            type="text"
                            name="crop_name"
                            value={form.crop_name}
                            onChange={handleChange}
                        />

                    </div>


                    <div className="form-group">

                        <label>
                            Category *
                        </label>

                        <select
                            name="category"
                            value={form.category}
                            onChange={handleChange}
                        >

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


                    <div className="form-row">

                        <div className="form-group">

                            <label>
                                Quantity *
                            </label>

                            <input
                                type="number"
                                name="quantity"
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
                                value={form.price}
                                onChange={handleChange}
                            />

                        </div>

                    </div>


                    <div className="form-group">

                        <label>
                            Description
                        </label>

                        <textarea
                            name="description"
                            rows="3"
                            value={form.description || ""}
                            onChange={handleChange}
                        />

                    </div>


                    <div className="form-group">

                        <label>
                            Crop Image
                        </label>

                        <input
                            type="text"
                            name="image"
                            value={form.image || ""}
                            onChange={handleChange}
                        />

                    </div>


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

                            <FaSave />

                            Save Changes

                        </button>

                    </div>

                </form>

            </div>

        </div>

    );
}

export default EditCropModal;