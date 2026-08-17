import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../components/Navbar";
import API from "../services/api";

import "../styles/profile.css";


function Profile() {

    const navigate = useNavigate();

    const [user, setUser] = useState(null);

    const [loading, setLoading] = useState(true);

    const [editing, setEditing] = useState(false);

    const [formData, setFormData] = useState({
        full_name: "",
        email: "",
        phone: "",
        address: "",
        village: "",
        role: ""
    });


    // ==========================================
    // GET PROFILE
    // ==========================================

    const fetchProfile = async () => {

        try {

            const token =
                localStorage.getItem("token");


            if (!token) {

                navigate("/login");

                return;

            }


            const response = await API.get(
                "/profile",
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );


            const profile =
                response.data.data;


            setUser(profile);


            setFormData({

                full_name:
                    profile.full_name || "",

                email:
                    profile.email || "",

                phone:
                    profile.phone || "",

                address:
                    profile.address || "",

                village:
                    profile.village || "",

                role:
                    profile.role || ""

            });


        }

        catch (error) {

            console.error(
                "Profile Error:",
                error.response?.data ||
                error.message
            );


            if (
                error.response?.status === 401
            ) {

                localStorage.removeItem("token");

                localStorage.removeItem("user");

                navigate("/login");

            }

        }

        finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        fetchProfile();

    }, []);


    // ==========================================
    // INPUT CHANGE
    // ==========================================

    const handleChange = (e) => {

        setFormData({

            ...formData,

            [e.target.name]: e.target.value

        });

    };


    // ==========================================
    // UPDATE PROFILE
    // ==========================================

    const handleUpdate = async (e) => {

        e.preventDefault();


        try {

            const token =
                localStorage.getItem("token");


            const response =
                await API.put(
                    "/profile",
                    {
                        full_name:
                            formData.full_name,

                        phone:
                            formData.phone,

                        address:
                            formData.address,

                        village:
                            formData.village
                    },
                    {
                        headers: {
                            Authorization:
                                `Bearer ${token}`
                        }
                    }
                );


            alert(
                response.data.message ||
                "Profile updated successfully"
            );


            setEditing(false);


            await fetchProfile();


            // Update localStorage user too

            const oldUser =
                JSON.parse(
                    localStorage.getItem("user")
                );


            localStorage.setItem(
                "user",
                JSON.stringify({
                    ...oldUser,
                    full_name:
                        formData.full_name,
                    phone:
                        formData.phone,
                    address:
                        formData.address,
                    village:
                        formData.village
                })
            );


        }

        catch (error) {

            console.error(
                "Update Profile Error:",
                error.response?.data ||
                error.message
            );


            alert(
                error.response?.data?.message ||
                "Failed to update profile"
            );

        }

    };


    // ==========================================
    // LOADING
    // ==========================================

    if (loading) {

        return (

            <>
                <Navbar />

                <div className="profile-loading">
                    Loading profile...
                </div>

            </>

        );

    }


    // ==========================================
    // PROFILE NOT FOUND
    // ==========================================

    if (!user) {

        return (

            <>
                <Navbar />

                <div className="profile-error">

                    <h2>
                        Profile not found
                    </h2>

                    <button
                        onClick={() =>
                            navigate("/")
                        }
                    >
                        Go Home
                    </button>

                </div>

            </>

        );

    }


    // ==========================================
    // PROFILE PAGE
    // ==========================================

    return (

        <>

            <Navbar />


            <main className="profile-page">


                <div className="profile-container">


                    {/* HEADER */}

                    <div className="profile-header">

                        <div>

                            <p className="profile-label">
                                SMARTFARM ACCOUNT
                            </p>

                            <h1>
                                My Profile
                            </h1>

                            <p>
                                View and manage your
                                account information.
                            </p>

                        </div>


                        <div className="profile-role">

                            {user.role === "farmer" &&
                                "🌱 Farmer"}

                            {user.role === "buyer" &&
                                "🛒 Buyer"}

                            {user.role === "admin" &&
                                "⚙️ Admin"}

                        </div>

                    </div>


                    {/* PROFILE CARD */}

                    <div className="profile-card">


                        {/* PROFILE ICON */}

                        <div className="profile-avatar">

                            {user.full_name
                                ?.charAt(0)
                                .toUpperCase()}

                        </div>


                        {!editing ? (

                            <>

                                <div className="profile-info">

                                    <div className="profile-field">

                                        <span>
                                            Full Name
                                        </span>

                                        <strong>
                                            {user.full_name}
                                        </strong>

                                    </div>


                                    <div className="profile-field">

                                        <span>
                                            Email
                                        </span>

                                        <strong>
                                            {user.email}
                                        </strong>

                                    </div>


                                    <div className="profile-field">

                                        <span>
                                            Phone
                                        </span>

                                        <strong>
                                            {user.phone ||
                                                "Not provided"}
                                        </strong>

                                    </div>


                                    <div className="profile-field">

                                        <span>
                                            Address
                                        </span>

                                        <strong>
                                            {user.address ||
                                                "Not provided"}
                                        </strong>

                                    </div>


                                    <div className="profile-field">

                                        <span>
                                            Village
                                        </span>

                                        <strong>
                                            {user.village ||
                                                "Not provided"}
                                        </strong>

                                    </div>


                                    <div className="profile-field">

                                        <span>
                                            Account Type
                                        </span>

                                        <strong className="role-text">

                                            {user.role
                                                ?.charAt(0)
                                                .toUpperCase()
                                                +
                                                user.role?.slice(1)}

                                        </strong>

                                    </div>

                                </div>


                                <button
                                    className="edit-profile-btn"
                                    onClick={() =>
                                        setEditing(true)
                                    }
                                >
                                    ✏️ Edit Profile
                                </button>

                            </>

                        ) : (

                            <form
                                className="profile-form"
                                onSubmit={handleUpdate}
                            >


                                <div className="form-group">

                                    <label>
                                        Full Name
                                    </label>

                                    <input
                                        type="text"
                                        name="full_name"
                                        value={
                                            formData.full_name
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        required
                                    />

                                </div>


                                <div className="form-group">

                                    <label>
                                        Email
                                    </label>

                                    <input
                                        type="email"
                                        value={
                                            formData.email
                                        }
                                        disabled
                                    />

                                    <small>
                                        Email cannot be changed.
                                    </small>

                                </div>


                                <div className="form-group">

                                    <label>
                                        Phone
                                    </label>

                                    <input
                                        type="text"
                                        name="phone"
                                        value={
                                            formData.phone
                                        }
                                        onChange={
                                            handleChange
                                        }
                                    />

                                </div>


                                <div className="form-group">

                                    <label>
                                        Address
                                    </label>

                                    <input
                                        type="text"
                                        name="address"
                                        value={
                                            formData.address
                                        }
                                        onChange={
                                            handleChange
                                        }
                                    />

                                </div>


                                <div className="form-group">

                                    <label>
                                        Village
                                    </label>

                                    <input
                                        type="text"
                                        name="village"
                                        value={
                                            formData.village
                                        }
                                        onChange={
                                            handleChange
                                        }
                                    />

                                </div>


                                <div className="profile-form-buttons">

                                    <button
                                        type="submit"
                                        className="save-profile-btn"
                                    >
                                        Save Changes
                                    </button>


                                    <button
                                        type="button"
                                        className="cancel-profile-btn"
                                        onClick={() =>
                                            setEditing(false)
                                        }
                                    >
                                        Cancel
                                    </button>

                                </div>

                            </form>

                        )}

                    </div>

                </div>

            </main>

        </>

    );

}


export default Profile;