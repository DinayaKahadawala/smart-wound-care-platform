// Reusable summary card used on the EP03 dashboard
function DashboardStatCard({ value, label }) {
    return (
        <div className="stat-card">

            {/* Displays the summary number */}
            <div className="stat-value">
                {value}
            </div>

            {/* Describes what the number represents */}
            <div className="stat-label">
                {label}
            </div>

        </div>
    )
}

// Allows this component to be used in other EP03 pages
export default DashboardStatCard