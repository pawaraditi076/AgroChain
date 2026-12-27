import { useEffect, useState } from "react";

import API from "../../services/api";

import { useToast } from "../ToastProvider";

import "../../styles/deliveryAddressModal.css";


function DeliveryAddressModal({
    crop,
    quantity,
    onClose,
    onSuccess
}) {

    const {
        success,
        error: errorToast
    } = useToast();


    // ==========================================
    // FORM
    // ==========================================

    const emptyAddress = {

        delivery_name: "",
        delivery_phone: "",
        delivery_address: "",
        delivery_village: "",
        delivery_taluka: "",
        delivery_district: "",
        delivery_state: "",
        delivery_pincode: "",
        delivery_instructions: ""

    };


    const [formData, setFormData] =
        useState(emptyAddress);


    // ==========================================
    // SAVED ADDRESS
    // ==========================================

    const [savedAddress, setSavedAddress] =
        useState(null);


    const [addressExists, setAddressExists] =
        useState(false);


    const [editing, setEditing] =
        useState(false);


    const [loadingAddress, setLoadingAddress] =
        useState(true);


    const [savingAddress, setSavingAddress] =
        useState(false);


    const [loading, setLoading] =
        useState(false);


    const [error, setError] =
        useState("");

    // ==========================================
    // PAYMENT METHOD STATE
    // ==========================================
    const [paymentMethod, setPaymentMethod] = useState("UPI");


    // ==========================================
    // GET TOKEN
    // ==========================================

    const getAuthConfig = () => {

        const token =
            localStorage.getItem("token");


        return {

            headers: {

                Authorization:
                    `Bearer ${token}`

            }

        };

    };


    // ==========================================
    // FETCH SAVED ADDRESS
    // ==========================================

    const fetchSavedAddress = async () => {

        try {

            setLoadingAddress(true);

            setError("");


            const response =
                await API.get(
                    "/address",
                    getAuthConfig()
                );


            if (
                response.data?.success &&
                response.data?.exists
            ) {

                const address =
                    response.data.data;


                setSavedAddress(address);

                setAddressExists(true);


                // Display saved address

                setFormData({

                    delivery_name:
                        address.delivery_name || "",

                    delivery_phone:
                        address.delivery_phone || "",

                    delivery_address:
                        address.delivery_address || "",

                    delivery_village:
                        address.delivery_village || "",

                    delivery_taluka:
                        address.delivery_taluka || "",

                    delivery_district:
                        address.delivery_district || "",

                    delivery_state:
                        address.delivery_state || "",

                    delivery_pincode:
                        address.delivery_pincode || "",

                    delivery_instructions:
                        address.delivery_instructions || ""

                });


                // Initially use saved address

                setEditing(false);

            }

            else {

                setSavedAddress(null);

                setAddressExists(false);

                setEditing(true);

            }

        }

        catch (err) {

            console.error(
                "Fetch Saved Address Error:",
                err.response?.data ||
                err.message
            );


            setError(
                "Unable to load saved address."
            );

            errorToast(
                err.response?.data?.message ||
                "Unable to load saved address."
            );

            setEditing(true);

        }

        finally {

            setLoadingAddress(false);

        }

    };


    // ==========================================
    // LOAD ADDRESS
    // ==========================================

    useEffect(() => {

        fetchSavedAddress();

    }, []);


    // ==========================================
    // HANDLE INPUT
    // ==========================================

    const handleChange = (e) => {
        const {
            name,
            value
        } = e.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));

        setError("");

        // Auto-lookup PIN code
        if (name === "delivery_pincode" && value.length === 6 && /^[1-9][0-9]{5}$/.test(value)) {
            API.get(`/address/lookup/${value}`).then((res) => {
                if (res.data?.success && res.data.data) {
                    const info = res.data.data;
                    setFormData(prev => ({
                        ...prev,
                        delivery_district: prev.delivery_district || info.officialDistrict || "",
                        delivery_state: prev.delivery_state || info.officialState || ""
                    }));
                }
            }).catch(() => {});
        }
    };


    // ==========================================
    // SAVE / UPDATE ADDRESS
    // ==========================================

    const saveAddress = async () => {

        setError("");


        // ======================================
        // VALIDATION
        // ======================================

        const requiredFields = [

            "delivery_name",
            "delivery_phone",
            "delivery_address",
            "delivery_village",
            "delivery_taluka",
            "delivery_district",
            "delivery_state",
            "delivery_pincode"

        ];


        const missing =
            requiredFields.find(
                field =>
                    !formData[field]?.trim()
            );


        if (missing) {

            const message =
                "Please fill all required delivery details.";

            setError(message);

            errorToast(message);

            return false;

        }


        // ======================================
        // PHONE
        // ======================================

        if (
            !/^[0-9]{10}$/.test(
                formData.delivery_phone
            )
        ) {

            const message =
                "Please enter a valid 10-digit phone number.";

            setError(message);

            errorToast(message);

            return false;

        }


        // ======================================
        // PINCODE
        // ======================================

        if (
            !/^[0-9]{6}$/.test(
                formData.delivery_pincode
            )
        ) {

            const message =
                "Please enter a valid 6-digit pincode.";

            setError(message);

            errorToast(message);

            return false;

        }


        try {

            setSavingAddress(true);


            let response;


            // ==================================
            // UPDATE EXISTING
            // ==================================

            if (addressExists) {

                response =
                    await API.put(

                        "/address",

                        formData,

                        getAuthConfig()

                    );

            }


            // ==================================
            // CREATE NEW
            // ==================================

            else {

                response =
                    await API.post(

                        "/address",

                        formData,

                        getAuthConfig()

                    );

            }


            if (
                response.data?.success
            ) {

                // Refresh saved address

                await fetchSavedAddress();


                setEditing(false);


                success(
                    addressExists
                        ? "Delivery address updated successfully!"
                        : "Delivery address saved successfully!"
                );


                return true;

            }


            const message =
                response.data?.message ||
                "Failed to save address.";

            setError(message);

            errorToast(message);


            return false;

        }

        catch (err) {

            console.error(
                "Save Address Error:",
                err.response?.data ||
                err.message
            );


            const message =
                err.response?.data?.message ||
                "Failed to save address.";


            setError(message);

            errorToast(message);


            return false;

        }

        finally {

            setSavingAddress(false);

        }

    };


    // ==========================================
    // EDIT ADDRESS
    // ==========================================

    const handleEdit = () => {

        setError("");

        setEditing(true);

    };


    // ==========================================
    // CANCEL EDIT
    // ==========================================

    const handleCancelEdit = () => {

        if (!savedAddress) {

            onClose();

            return;

        }


        // Restore saved address

        setFormData({

            delivery_name:
                savedAddress.delivery_name || "",

            delivery_phone:
                savedAddress.delivery_phone || "",

            delivery_address:
                savedAddress.delivery_address || "",

            delivery_village:
                savedAddress.delivery_village || "",

            delivery_taluka:
                savedAddress.delivery_taluka || "",

            delivery_district:
                savedAddress.delivery_district || "",

            delivery_state:
                savedAddress.delivery_state || "",

            delivery_pincode:
                savedAddress.delivery_pincode || "",

            delivery_instructions:
                savedAddress.delivery_instructions || ""

        });


        setEditing(false);

        setError("");

    };


    // ==========================================
    // USE SAVED ADDRESS
    // ==========================================

    const useSavedAddress = async () => {

        setError("");


        // Saved address already exists,
        // so directly place the order.

        await placeOrder();

    };


    // ==========================================
    // PLACE ORDER
    // ==========================================

    const placeOrder = async () => {
        try {
            if (Number(quantity) <= 0) {
                setError("Quantity must be greater than zero. Negative weights are strictly not allowed.");
                return;
            }

            if (!/^\d+(\.\d{1,3})?$/.test(String(quantity).trim())) {
                setError("Order quantity can have at most 3 digits after the decimal point (e.g. 10.500).");
                return;
            }

            setLoading(true);
            setError("");

            const token =
                localStorage.getItem("token");

            // ==================================
            // ORDER DATA
            // ==================================

            const orderData = {
                farmer_id:
                    crop.farmer_id,

                crop_id:
                    crop.crop_id,

                quantity:
                    Number(quantity),

                price_per_unit:
                    crop.price,

                payment_method:
                    paymentMethod,

                // DELIVERY SNAPSHOT
                delivery_name:
                    formData.delivery_name.trim(),

                delivery_phone:
                    formData.delivery_phone.trim(),

                delivery_address:
                    formData.delivery_address.trim(),

                delivery_village:
                    formData.delivery_village.trim(),

                delivery_taluka:
                    formData.delivery_taluka.trim(),

                delivery_district:
                    formData.delivery_district.trim(),

                delivery_state:
                    formData.delivery_state.trim(),

                delivery_pincode:
                    formData.delivery_pincode.trim(),

                delivery_instructions:
                    formData.delivery_instructions.trim()
            };


            const response =
                await API.post(

                    "/orders",

                    orderData,

                    {

                        headers: {

                            Authorization:
                                `Bearer ${token}`

                        }

                    }

                );


            if (
                response.data?.success
            ) {

                success(
                    "Order placed successfully!"
                );


                if (onSuccess) {

                    onSuccess(
                        response.data
                    );

                }


                onClose();

            }

            else {

                const message =
                    response.data?.message ||
                    "Failed to place order.";

                setError(message);

                errorToast(message);

            }

        }

        catch (err) {

            console.error(
                "Place Order Error:",
                err.response?.data ||
                err.message
            );


            const message =
                err.response?.data?.message ||
                "Failed to place order.";


            setError(message);

            errorToast(message);

        }

        finally {

            setLoading(false);

        }

    };


    // ==========================================
    // SAVE + PLACE ORDER
    // ==========================================

    const handleSaveAndPlace = async () => {

        const saved =
            await saveAddress();


        if (saved) {

            // Form already contains the
            // latest address.

            await placeOrder();

        }

    };


    const renderPaymentSection = () => (
        <div className="delivery-payment-section" style={{
            marginTop: "16px",
            marginBottom: "16px",
            padding: "16px",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            background: "#f8fafc"
        }}>
            <h4 style={{ margin: "0 0 10px 0", color: "#1e293b", fontSize: "0.95rem", display: "flex", alignItems: "center", gap: "8px" }}>
                💳 Select Payment Method
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <label style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px",
                    border: paymentMethod === "UPI" ? "2px solid #16a34a" : "1px solid #cbd5e1",
                    borderRadius: "6px",
                    background: paymentMethod === "UPI" ? "#f0fdf4" : "#ffffff",
                    cursor: "pointer",
                    fontSize: "0.9rem"
                }}>
                    <input
                        type="radio"
                        name="pay_method"
                        value="UPI"
                        checked={paymentMethod === "UPI"}
                        onChange={() => setPaymentMethod("UPI")}
                    />
                    <div>
                        <strong>UPI (Online Payment)</strong>
                        <div style={{ fontSize: "0.75rem", color: "#64748b" }}>GPay / PhonePe / QR</div>
                    </div>
                </label>

                <label style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px",
                    border: paymentMethod === "COD" ? "2px solid #16a34a" : "1px solid #cbd5e1",
                    borderRadius: "6px",
                    background: paymentMethod === "COD" ? "#f0fdf4" : "#ffffff",
                    cursor: "pointer",
                    fontSize: "0.9rem"
                }}>
                    <input
                        type="radio"
                        name="pay_method"
                        value="COD"
                        checked={paymentMethod === "COD"}
                        onChange={() => setPaymentMethod("COD")}
                    />
                    <div>
                        <strong>Cash on Delivery</strong>
                        <div style={{ fontSize: "0.75rem", color: "#64748b" }}>Pay upon delivery</div>
                    </div>
                </label>
            </div>

            {paymentMethod === "UPI" && (
                <div style={{ marginTop: "10px", padding: "10px", background: "#ecfdf5", borderRadius: "6px", border: "1px solid #a7f3d0" }}>
                    <div style={{ fontSize: "0.82rem", fontWeight: "600", color: "#065f46" }}>
                        Pay Total: ₹{(Number(quantity || 0) * Number(crop?.price || 0)).toFixed(2)} via Dynamic UPI QR
                    </div>
                    <div style={{ marginTop: "4px", fontSize: "0.76rem", color: "#047857" }}>
                        Your order will start as <strong>Pending</strong> with payment status <strong>PENDING</strong>. Once the farmer accepts your order, we will email you their dynamic UPI QR code and enable Scan &amp; Pay in your Buyer Dashboard.
                    </div>
                </div>
            )}
        </div>
    );

    // ==========================================
    // LOADING ADDRESS
    // ==========================================

    if (loadingAddress) {

        return (

            <div className="delivery-modal-overlay">

                <div className="delivery-modal">

                    <div className="delivery-loading">

                        <div className="delivery-loading-icon">

                            📍

                        </div>

                        <h3>

                            Loading your address...

                        </h3>

                        <p>

                            Please wait.

                        </p>

                    </div>

                </div>

            </div>

        );

    }


    return (

        <div
            className="delivery-modal-overlay"
            onClick={onClose}
        >

            <div
                className="delivery-modal"
                onClick={(e) =>
                    e.stopPropagation()
                }
            >


                {/* ==================================
                    HEADER
                ================================== */}

                <div className="delivery-modal-header">

                    <div>

                        <span className="delivery-label">

                            DELIVERY DETAILS

                        </span>


                        <h2>

                            Delivery Address

                        </h2>


                        <p>

                            {addressExists && !editing

                                ? "Use your saved address or edit it before placing the order."

                                : "Enter your delivery details."

                            }

                        </p>

                    </div>


                    <button

                        type="button"

                        className="delivery-close-btn"

                        onClick={onClose}

                        disabled={
                            loading ||
                            savingAddress
                        }

                    >

                        ×

                    </button>

                </div>



                {/* ==================================
                    ORDER SUMMARY
                ================================== */}

                <div className="delivery-order-summary">

                    <div>

                        <span>
                            Crop
                        </span>

                        <strong>
                            {crop.crop_name}
                        </strong>

                    </div>


                    <div>

                        <span>
                            Quantity
                        </span>

                        <strong>

                            {quantity}{" "}

                            {crop.unit || "Kg"}

                        </strong>

                    </div>


                    <div>

                        <span>
                            Price
                        </span>

                        <strong>

                            ₹{crop.price}/
                            {crop.unit || "Kg"}

                        </strong>

                    </div>

                </div>



                {/* ==================================
                    SAVED ADDRESS VIEW
                ================================== */}

                {addressExists && !editing ? (

                    <div className="saved-address-card">


                        <div className="saved-address-top">

                            <div>

                                <span className="saved-address-label">

                                    📍 SAVED ADDRESS

                                </span>

                                <h3>

                                    {savedAddress.delivery_name}

                                </h3>

                            </div>


                            <button

                                type="button"

                                className="edit-address-btn"

                                onClick={
                                    handleEdit
                                }

                            >

                                ✎ Edit Address

                            </button>

                        </div>


                        <div className="saved-address-details">

                            <p>

                                📞{" "}

                                <strong>

                                    {
                                        savedAddress.delivery_phone
                                    }

                                </strong>

                            </p>


                            <p>

                                {

                                    savedAddress.delivery_address

                                }

                            </p>


                            <p>

                                {

                                    savedAddress.delivery_village

                                }

                                {savedAddress.delivery_taluka &&
                                    `, ${savedAddress.delivery_taluka}`
                                }

                                {savedAddress.delivery_district &&
                                    `, ${savedAddress.delivery_district}`
                                }

                            </p>


                            <p>

                                {

                                    savedAddress.delivery_state

                                }

                                {" - "}

                                {

                                    savedAddress.delivery_pincode

                                }

                            </p>


                            {savedAddress.delivery_instructions && (

                                <div className="saved-address-instructions">

                                    <strong>

                                        📝 Delivery Instructions

                                    </strong>

                                    <span>

                                        {

                                            savedAddress.delivery_instructions

                                        }

                                    </span>

                                </div>

                            )}

                        </div>

                        {renderPaymentSection()}

                        {/* USE SAVED ADDRESS */}

                        <button

                            type="button"

                            className="use-saved-address-btn"

                            onClick={
                                useSavedAddress
                            }

                            disabled={loading}

                        >

                            {loading

                                ? "Placing Order..."

                                : "✓ Use This Address & Place Order"

                            }

                        </button>

                    </div>

                ) : (


                    /* ==================================
                       ADDRESS FORM
                    ================================== */

                    <form

                        onSubmit={(e) => {

                            e.preventDefault();

                            handleSaveAndPlace();

                        }}

                    >

                        <div className="delivery-form-grid">


                            {/* FULL NAME */}

                            <div className="delivery-form-group">

                                <label>

                                    Full Name *

                                </label>

                                <input

                                    type="text"

                                    name="delivery_name"

                                    value={
                                        formData.delivery_name
                                    }

                                    onChange={
                                        handleChange
                                    }

                                    placeholder=
                                        "Enter full name"

                                    disabled={
                                        loading ||
                                        savingAddress
                                    }

                                />

                            </div>


                            {/* PHONE */}

                            <div className="delivery-form-group">

                                <label>

                                    Phone Number *

                                </label>

                                <input

                                    type="tel"

                                    name="delivery_phone"

                                    value={
                                        formData.delivery_phone
                                    }

                                    onChange={
                                        handleChange
                                    }

                                    placeholder=
                                        "10-digit mobile number"

                                    maxLength="10"

                                    disabled={
                                        loading ||
                                        savingAddress
                                    }

                                />

                            </div>


                            {/* ADDRESS */}

                            <div className="delivery-form-group full-width">

                                <label>

                                    House / Street Address *

                                </label>

                                <textarea

                                    name="delivery_address"

                                    value={
                                        formData.delivery_address
                                    }

                                    onChange={
                                        handleChange
                                    }

                                    placeholder=
                                        "House number, street, landmark..."

                                    rows="2"

                                    disabled={
                                        loading ||
                                        savingAddress
                                    }

                                />

                            </div>


                            {/* VILLAGE */}

                            <div className="delivery-form-group">

                                <label>

                                    Village / Town *

                                </label>

                                <input

                                    type="text"

                                    name="delivery_village"

                                    value={
                                        formData.delivery_village
                                    }

                                    onChange={
                                        handleChange
                                    }

                                    placeholder=
                                        "Village / Town"

                                    disabled={
                                        loading ||
                                        savingAddress
                                    }

                                />

                            </div>


                            {/* TALUKA */}

                            <div className="delivery-form-group">

                                <label>

                                    Taluka *

                                </label>

                                <input

                                    type="text"

                                    name="delivery_taluka"

                                    value={
                                        formData.delivery_taluka
                                    }

                                    onChange={
                                        handleChange
                                    }

                                    placeholder="Taluka"

                                    disabled={
                                        loading ||
                                        savingAddress
                                    }

                                />

                            </div>


                            {/* DISTRICT */}

                            <div className="delivery-form-group">

                                <label>

                                    District *

                                </label>

                                <input

                                    type="text"

                                    name="delivery_district"

                                    value={
                                        formData.delivery_district
                                    }

                                    onChange={
                                        handleChange
                                    }

                                    placeholder="District"

                                    disabled={
                                        loading ||
                                        savingAddress
                                    }

                                />

                            </div>


                            {/* STATE */}

                            <div className="delivery-form-group">

                                <label>

                                    State *

                                </label>

                                <input

                                    type="text"

                                    name="delivery_state"

                                    value={
                                        formData.delivery_state
                                    }

                                    onChange={
                                        handleChange
                                    }

                                    placeholder="State"

                                    disabled={
                                        loading ||
                                        savingAddress
                                    }

                                />

                            </div>


                            {/* PINCODE */}

                            <div className="delivery-form-group">

                                <label>

                                    Pincode *

                                </label>

                                <input

                                    type="text"

                                    name="delivery_pincode"

                                    value={
                                        formData.delivery_pincode
                                    }

                                    onChange={
                                        handleChange
                                    }

                                    placeholder=
                                        "6-digit pincode"

                                    maxLength="6"

                                    disabled={
                                        loading ||
                                        savingAddress
                                    }

                                />

                            </div>


                            {/* INSTRUCTIONS */}

                            <div className="delivery-form-group full-width">

                                <label>

                                    Delivery Instructions

                                    <span>

                                        {" "} (Optional)

                                    </span>

                                </label>

                                <textarea

                                    name="delivery_instructions"

                                    value={
                                        formData.delivery_instructions
                                    }

                                    onChange={
                                        handleChange
                                    }

                                    placeholder=
                                        "Example: Please call before delivery."

                                    rows="2"

                                    disabled={
                                        loading ||
                                        savingAddress
                                    }

                                />

                            </div>

                        </div>


                        {/* ==================================
                            ERROR
                        ================================== */}

                        {error && (

                            <div className="delivery-error">

                                ⚠️ {error}

                            </div>

                        )}


                        {renderPaymentSection()}

                        {/* ==================================
                            FORM ACTIONS
                        ================================== */}

                        <div className="delivery-actions">


                            {/* CANCEL */}

                            <button

                                type="button"

                                className="delivery-cancel-btn"

                                onClick={
                                    handleCancelEdit
                                }

                                disabled={
                                    loading ||
                                    savingAddress
                                }

                            >

                                Cancel

                            </button>


                            {/* SAVE / UPDATE */}

                            <button

                                type="submit"

                                className="delivery-submit-btn"

                                disabled={
                                    loading ||
                                    savingAddress
                                }

                            >

                                {savingAddress

                                    ? "Saving Address..."

                                    : addressExists

                                        ? "Save Changes & Place Order"

                                        : "Save Address & Place Order"

                                }

                            </button>

                        </div>

                    </form>

                )}


                {/* ==================================
                    ERROR FOR SAVED ADDRESS VIEW
                ================================== */}

                {error &&
                    addressExists &&
                    !editing && (

                    <div className="delivery-error">

                        ⚠️ {error}

                    </div>

                )}

            </div>

        </div>

    );

}


export default DeliveryAddressModal;