
import "../../styles/governmentFilters.css";


function GovernmentFilters({
    search,
    setSearch,

    state,
    setState,

    applicationMode,
    setApplicationMode,

    states = [],
    applicationModes = [],

    onClear
}) {

    // ==========================================
    // PREPARE STATES
    // ==========================================

    const sortedStates = [...states].sort(
        (a, b) => {

            // All India should always come first
            if (a === "All India") return -1;

            if (b === "All India") return 1;

            return a.localeCompare(b);

        }
    );


    // ==========================================
    // PREPARE APPLICATION MODES
    // ==========================================

    const sortedApplicationModes = [
        ...applicationModes
    ].sort(
        (a, b) => a.localeCompare(b)
    );


    // ==========================================
    // CHECK ACTIVE FILTERS
    // ==========================================

    const hasActiveFilters =
        search.trim() !== "" ||
        state !== "all" ||
        applicationMode !== "all";


    // ==========================================
    // ACTIVE FILTER COUNT
    // ==========================================

    let activeFilterCount = 0;

    if (search.trim() !== "") {
        activeFilterCount++;
    }

    if (state !== "all") {
        activeFilterCount++;
    }

    if (applicationMode !== "all") {
        activeFilterCount++;
    }


    return (

        <section
            className="government-filters"
            aria-label="Government scheme filters"
        >

            {/* ==================================
                SEARCH
            ================================== */}

            <div className="government-search-box">

                <span
                    className="government-search-icon"
                    aria-hidden="true"
                >
                    🔍
                </span>

                <input
                    type="text"
                    placeholder="Search government schemes..."
                    value={search}
                    onChange={(e) =>
                        setSearch(e.target.value)
                    }
                    aria-label="Search government schemes"
                />

                {/* SEARCH CLEAR */}

                {search && (

                    <button
                        type="button"
                        className="government-search-clear"
                        onClick={() => setSearch("")}
                        aria-label="Clear search"
                    >
                        ×
                    </button>

                )}

            </div>


            {/* ==================================
                FILTER ROW
                STATE + APPLICATION MODE
            ================================== */}

            <div className="government-filter-row">

                {/* STATE */}

                <div className="government-filter-group">

                    <label htmlFor="government-state">
                        State
                    </label>

                    <select
                        id="government-state"
                        value={state}
                        onChange={(e) =>
                            setState(e.target.value)
                        }
                    >

                        <option value="all">
                            All States
                        </option>

                        {/* ALL INDIA FIRST */}

                        {sortedStates
                            .filter((item) =>
                                item === "All India"
                            )
                            .map((item) => (

                                <option
                                    key={item}
                                    value={item}
                                >
                                    🇮🇳 {item}
                                </option>

                            ))
                        }

                        {/* OTHER STATES */}

                        {sortedStates
                            .filter((item) =>
                                item !== "All India"
                            )
                            .map((item) => (

                                <option
                                    key={item}
                                    value={item}
                                >
                                    {item}
                                </option>

                            ))
                        }

                    </select>

                </div>


                {/* APPLICATION MODE */}

                <div className="government-filter-group">

                    <label htmlFor="government-mode">
                        Application Mode
                    </label>

                    <select
                        id="government-mode"
                        value={applicationMode}
                        onChange={(e) =>
                            setApplicationMode(e.target.value)
                        }
                    >

                        <option value="all">
                            All Modes
                        </option>

                        {sortedApplicationModes.map((item) => (

                            <option
                                key={item}
                                value={item}
                            >
                                {item}
                            </option>

                        ))}

                    </select>

                </div>


                {/* CLEAR FILTERS */}

                {hasActiveFilters && (

                    <button
                        type="button"
                        className="government-clear-btn"
                        onClick={onClear}
                    >
                        ✕ Clear Filters
                    </button>

                )}

            </div>


            {/* ==================================
                ACTIVE FILTER SUMMARY
            ================================== */}

            {hasActiveFilters && (

                <div className="government-filter-summary">

                    <span>
                        🔎{" "}
                        {activeFilterCount}
                        {activeFilterCount === 1
                            ? " filter"
                            : " filters"
                        }{" "}
                        applied
                    </span>

                    {state !== "all" && (

                        <span className="filter-tag">
                            📍 {state}
                        </span>

                    )}

                    {applicationMode !== "all" && (

                        <span className="filter-tag">
                            💻 {applicationMode}
                        </span>

                    )}

                </div>

            )}

        </section>

    );

}


export default GovernmentFilters;
