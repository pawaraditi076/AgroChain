const fs = require("fs");
const path = require("path");

const db = require("../config/db");


// ==========================================
// READ JSON FILE
// ==========================================

const filePath = path.join(
    __dirname,
    "../data/governmentSchemes.json"
);


const schemes = JSON.parse(
    fs.readFileSync(
        filePath,
        "utf8"
    )
);


console.log(
    `Found ${schemes.length} schemes.`
);


// ==========================================
// CLEAR OLD DATA
// ==========================================

const deleteQuery =
    "DELETE FROM government_schemes";


db.query(
    deleteQuery,
    (deleteError) => {

        if (deleteError) {

            console.error(
                "Error clearing table:",
                deleteError
            );

            process.exit(1);

        }


        console.log(
            "Old government scheme data removed."
        );


        // ======================================
        // INSERT DATA
        // ======================================

        const insertQuery = `

            INSERT INTO government_schemes (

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

            )

            VALUES ?

        `;


        const values =
            schemes.map(
                scheme => [

                    scheme.scheme_name,

                    scheme.state_name,

                    scheme.category,

                    scheme.application_mode,

                    scheme.description,

                    scheme.benefits,

                    scheme.eligibility,

                    scheme.required_documents,

                    scheme.official_link,

                    scheme.status || "Active",

                    scheme.last_updated || null

                ]
            );


        db.query(
            insertQuery,
            [values],
            (insertError, result) => {

                if (insertError) {

                    console.error(
                        "Error inserting schemes:",
                        insertError
                    );

                    process.exit(1);

                }


                console.log(
                    `Successfully inserted ${result.affectedRows} government schemes.`
                );


                process.exit(0);

            }
        );

    }
);