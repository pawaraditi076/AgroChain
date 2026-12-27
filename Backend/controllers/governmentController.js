const db = require("../config/db");


// ==========================================
// GET ALL GOVERNMENT SCHEMES
// ==========================================

exports.getAllSchemes = (req, res) => {

    const query = `

        SELECT
            scheme_id,
            scheme_name,
            state_name,
            category,
            application_mode,
            description,
            benefits,
            eligibility,
            required_documents,
            official_link,
            status,
            last_updated

        FROM government_schemes

        ORDER BY
            state_name,
            scheme_name

    `;


    db.query(
        query,
        (error, results) => {

            if (error) {

                console.error(
                    "Get Government Schemes Error:",
                    error
                );


                return res.status(500).json({

                    success: false,

                    message:
                        "Unable to load government schemes."

                });

            }


            res.json({

                success: true,

                data: results

            });

        }
    );

};


// ==========================================
// GET SCHEME BY ID
// ==========================================

exports.getSchemeById = (req, res) => {

    const {
        id
    } = req.params;


    const query = `

        SELECT
            scheme_id,
            scheme_name,
            state_name,
            category,
            application_mode,
            description,
            benefits,
            eligibility,
            required_documents,
            official_link,
            status,
            last_updated

        FROM government_schemes

        WHERE scheme_id = ?

        LIMIT 1

    `;


    db.query(
        query,
        [id],
        (error, results) => {

            if (error) {

                console.error(
                    "Get Government Scheme Error:",
                    error
                );


                return res.status(500).json({

                    success: false,

                    message:
                        "Unable to load government scheme."

                });

            }


            if (
                results.length === 0
            ) {

                return res.status(404).json({

                    success: false,

                    message:
                        "Government scheme not found."

                });

            }


            res.json({

                success: true,

                data: results[0]

            });

        }
    );

};