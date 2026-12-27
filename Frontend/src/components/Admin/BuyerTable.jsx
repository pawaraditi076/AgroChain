function BuyerTable({
    buyers,
    onView,
    formatDate
}) {

    return (

        <div className="admin-buyer-table-wrapper">

            <table className="admin-buyer-table">

                <thead>

                    <tr>

                        <th>
                            Buyer
                        </th>

                        <th>
                            Contact
                        </th>

                        <th>
                            Village
                        </th>

                        <th>
                            Orders
                        </th>

                        <th>
                            Registered
                        </th>

                        <th>
                            Action
                        </th>

                    </tr>

                </thead>


                <tbody>

                    {buyers.map((buyer) => (

                        <tr
                            key={buyer.user_id}
                        >

                            {/* ==========================
                                BUYER
                            ========================== */}

                            <td>

                                <div className="admin-buyer-profile">

                                    <div className="admin-buyer-avatar">

                                        {
                                            buyer.full_name
                                                ?.charAt(0)
                                                ?.toUpperCase() ||
                                            "B"
                                        }

                                    </div>


                                    <div className="admin-buyer-name">

                                        <strong>

                                            {
                                                buyer.full_name ||
                                                "Buyer"
                                            }

                                        </strong>


                                        <small>

                                            ID #

                                            {
                                                buyer.user_id
                                            }

                                        </small>

                                    </div>

                                </div>

                            </td>



                            {/* ==========================
                                CONTACT
                            ========================== */}

                            <td>

                                <div className="admin-buyer-contact">

                                    <span>

                                        📧{" "}

                                        {
                                            buyer.email ||
                                            "-"
                                        }

                                    </span>


                                    <span>

                                        📱{" "}

                                        {
                                            buyer.phone?.trim() ||
                                            "-"
                                        }

                                    </span>

                                </div>

                            </td>



                            {/* ==========================
                                VILLAGE
                            ========================== */}

                            <td>

                                <span className="admin-buyer-village">

                                    📍{" "}

                                    {
                                        buyer.village?.trim() ||
                                        "Not provided"
                                    }

                                </span>

                            </td>



                            {/* ==========================
                                ORDERS
                            ========================== */}

                            <td>

                                <span className="admin-buyer-order-count">

                                    {
                                        Number(
                                            buyer.order_count
                                        ) || 0
                                    }

                                </span>

                            </td>



                            {/* ==========================
                                REGISTERED
                            ========================== */}

                            <td>

                                <span className="admin-buyer-date">

                                    {
                                        formatDate(
                                            buyer.created_at
                                        )
                                    }

                                </span>

                            </td>



                            {/* ==========================
                                VIEW
                            ========================== */}

                            <td>

                                <button

                                    type="button"

                                    className="admin-view-buyer-btn"

                                    onClick={() =>
                                        onView(buyer)
                                    }

                                >

                                    View

                                </button>

                            </td>

                        </tr>

                    ))}

                </tbody>

            </table>

        </div>

    );

}


export default BuyerTable;