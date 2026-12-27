function FarmerTable({
    farmers,
    onView,
    formatDate
}) {

    return (

        <div className="admin-farmer-table-wrapper">

            <table className="admin-farmer-table">

                <thead>

                    <tr>

                        <th>
                            ID
                        </th>

                        <th>
                            Farmer
                        </th>

                        <th>
                            Email
                        </th>

                        <th>
                            Phone
                        </th>

                        <th>
                            Village
                        </th>

                        <th>
                            Crops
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

                    {farmers.map(
                        (farmer) => (

                            <tr
                                key={
                                    farmer.user_id
                                }
                            >

                                {/* ID */}

                                <td>

                                    <span className="farmer-id">

                                        #
                                        {
                                            farmer.user_id
                                        }

                                    </span>

                                </td>


                                {/* NAME */}

                                <td>

                                    <div className="farmer-table-name">

                                        <div className="farmer-avatar">

                                            {
                                                farmer.full_name
                                                    ?.charAt(0)
                                                    ?.toUpperCase() ||
                                                "F"
                                            }

                                        </div>


                                        <strong>

                                            {
                                                farmer.full_name ||
                                                "Farmer"
                                            }

                                        </strong>

                                    </div>

                                </td>


                                {/* EMAIL */}

                                <td>

                                    <span className="farmer-email">

                                        {
                                            farmer.email ||
                                            "-"
                                        }

                                    </span>

                                </td>


                                {/* PHONE */}

                                <td>

                                    {
                                        farmer.phone ||
                                        "-"
                                    }

                                </td>


                                {/* VILLAGE */}

                                <td>

                                    {
                                        farmer.village ||
                                        "-"
                                    }

                                </td>


                                {/* CROPS */}

                                <td>

                                    <span className="crop-count-badge">

                                        {
                                            Number(
                                                farmer.crop_count
                                            ) || 0
                                        }

                                    </span>

                                </td>


                                {/* DATE */}

                                <td>

                                    {
                                        formatDate(
                                            farmer.created_at
                                        )
                                    }

                                </td>


                                {/* ACTION */}

                                <td>

                                    <button

                                        type="button"

                                        className="view-farmer-btn"

                                        onClick={() =>
                                            onView(
                                                farmer
                                            )
                                        }

                                    >

                                        View

                                    </button>

                                </td>

                            </tr>

                        )
                    )}

                </tbody>

            </table>

        </div>

    );

}


export default FarmerTable;