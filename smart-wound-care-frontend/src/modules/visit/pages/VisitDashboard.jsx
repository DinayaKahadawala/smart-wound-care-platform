import {
    useCallback,
    useEffect,
    useState
} from 'react'
import Layout from '../../../common/components/Layout';

// Import reusable dashboard summary card component
import DashboardStatCard from '../components/DashboardStatCard'


// =====================================================
// SHARED API HELPER
// =====================================================

/**
 * Fetches protected JSON data from the Spring Boot backend.
 *
 * The JWT saved during login is automatically added
 * to the Authorization header.
 */
async function fetchProtectedJson(
    url,
    token,
    fallbackMessage
) {

    const response =
        await fetch(
            url,
            {
                headers: {

                    // Send JWT to Spring Security
                    Authorization:
                        `Bearer ${token}`
                }
            }
        )


    /*
     * Read the response as text first.
     *
     * This prevents:
     * "Unexpected end of JSON input"
     * when Spring Security returns an empty response body.
     */
    const responseText =
        await response.text()


    let data = null


    // Only parse JSON when a response body exists.
    if (responseText) {

        try {

            data =
                JSON.parse(responseText)

        } catch {

            throw new Error(
                fallbackMessage
            )
        }
    }


    // Backend returned an error response.
    if (!response.ok) {

        throw new Error(
            data?.message ||
            fallbackMessage
        )
    }


    /*
     * Successful list endpoints should normally
     * return an array.
     *
     * If the body is empty, return an empty array
     * instead of crashing the dashboard.
     */
    return data ?? []
}


// =====================================================
// DASHBOARD COMPONENT
// =====================================================

function VisitDashboard() {

    // =====================================================
    // AUTHENTICATED USER
    // =====================================================

    /*
     * App.jsx stores the authenticated user
     * in sessionStorage after login.
     */
    const token = localStorage.getItem('token')
    const role = localStorage.getItem('role')
    const authUser = { token, role, staffId: localStorage.getItem('staffId') }


    // =====================================================
    // STATE
    // =====================================================

    // Today's appointments
    const [todayAppointments, setTodayAppointments] =
        useState([])

    // Patients currently waiting
    const [waitingQueue, setWaitingQueue] =
        useState([])

    // Doctor active queue
    const [doctorQueue, setDoctorQueue] =
        useState([])

    // Consultations completed today
    const [completedToday, setCompletedToday] =
        useState([])

    // Page loading state
    const [loading, setLoading] =
        useState(false)

    // Error message
    const [error, setError] =
        useState('')


    // =====================================================
    // LOAD DASHBOARD DATA
    // =====================================================

    const loadDashboardData =
        useCallback(async () => {

            setLoading(true)
            setError('')


            try {

                // User must have a valid JWT.
                if (!token) {

                    throw new Error(
                        'Authentication token is missing. Please sign in again.'
                    )
                }


                // =================================================
                // RECEPTIONIST DASHBOARD
                // =================================================

                if (role === 'RECEPTIONIST') {

                    /*
                     * Receptionists may access:
                     *
                     * - Today's appointments
                     * - Current waiting queue
                     * - Completed consultations
                     *
                     * They are intentionally NOT allowed to
                     * access the Doctor Queue endpoint.
                     */
                    const [
                        appointmentsData,
                        waitingData,
                        completedData
                    ] = await Promise.all([

                        // Today's appointments
                        fetchProtectedJson(
                            'http://localhost:8080/api/appointments/today',
                            token,
                            'Unable to load today\'s appointments.'
                        ),


                        // Current waiting patients
                        fetchProtectedJson(
                            'http://localhost:8080/api/queue/waiting',
                            token,
                            'Unable to load waiting queue.'
                        ),


                        // Consultations completed today
                        fetchProtectedJson(
                            'http://localhost:8080/api/queue/completed-today',
                            token,
                            'Unable to load completed consultations.'
                        )
                    ])


                    setTodayAppointments(
                        appointmentsData
                    )

                    setWaitingQueue(
                        waitingData
                    )

                    /*
                     * Receptionist cannot request the
                     * doctor-only queue endpoint.
                     */
                    setDoctorQueue([])

                    setCompletedToday(
                        completedData
                    )
                }


                    // =================================================
                    // DOCTOR DASHBOARD
                // =================================================

                else if (role === 'DOCTOR') {

                    /*
                     * Doctors may access their own active queue
                     * and completed consultation information.
                     *
                     * Receptionist-only appointment and waiting
                     * endpoints are not requested here.
                     */

                    const doctorId =
                        authUser?.staffId


                    const [
                        doctorData,
                        completedData
                    ] = await Promise.all([

                        // Doctor's active queue
                        fetchProtectedJson(
                            `http://localhost:8080/api/queue/doctor/${doctorId}/waiting`,
                            token,
                            'Unable to load doctor queue.'
                        ),


                        // Completed consultations
                        fetchProtectedJson(
                            'http://localhost:8080/api/queue/completed-today',
                            token,
                            'Unable to load completed consultations.'
                        )
                    ])


                    /*
                     * Doctor does not call receptionist-only
                     * dashboard endpoints.
                     */
                    setTodayAppointments([])

                    setWaitingQueue([])

                    setDoctorQueue(
                        doctorData
                    )

                    setCompletedToday(
                        completedData
                    )
                }


                // Unknown role
                else {

                    throw new Error(
                        'Unknown user role.'
                    )
                }


            } catch (err) {

                setError(
                    err instanceof Error
                        ? err.message
                        : 'Unable to load dashboard data.'
                )


                console.error(
                    'Dashboard loading error:',
                    err
                )

            } finally {

                setLoading(false)
            }

        }, [
            token,
            role,
            authUser?.staffId
        ])


    // =====================================================
    // LOAD DASHBOARD WHEN PAGE OPENS
    // =====================================================

    useEffect(() => {

        /*
         * Load dashboard data after the
         * component has been rendered.
         */
        const timeoutId =
            window.setTimeout(
                () => {

                    void loadDashboardData()

                },
                0
            )


        // Cleanup when component is removed.
        return () => {

            window.clearTimeout(
                timeoutId
            )
        }

    }, [loadDashboardData])


    // =====================================================
    // DASHBOARD CALCULATIONS
    // =====================================================

    // Number of appointments scheduled today.
    const todayAppointmentsCount =
        todayAppointments.length


    /*
     * Number of patients currently waiting.
     *
     * Receptionist:
     * The receptionist endpoint already returns
     * only WAITING patients.
     *
     * Doctor:
     * The doctor active queue contains WAITING,
     * CALLED and IN_CONSULTATION patients.
     * Therefore only WAITING entries are counted.
     */
    const waitingPatientsCount =
        role === 'DOCTOR'
            ? doctorQueue.filter(
                (entry) =>
                    entry.status === 'WAITING'
            ).length
            : waitingQueue.length


    // Number currently in consultation.
    const inConsultationCount =
        doctorQueue.filter(
            (entry) =>
                entry.status ===
                'IN_CONSULTATION'
        ).length


    // Number of consultations completed today.
    const completedTodayCount =
        completedToday.length


    // =====================================================
    // PAGE UI
    // =====================================================

    return (
        <Layout pageTitle="Visit Dashboard" role={role?.toLowerCase()}>
        <div>

            {/* Dashboard heading */}
            <h2 className="page-title">
                Dashboard
            </h2>


            {/* Dashboard description */}
            <p className="page-description">
                Overview of today's appointments and patient queue activity.
            </p>


            {/* =================================================
                ERROR MESSAGE
                ================================================= */}

            {error && (
                <p
                    style={{
                        color: '#c93c3c',
                        marginBottom: '14px',
                    }}
                >
                    {error}
                </p>
            )}


            {/* =================================================
                LOADING MESSAGE
                ================================================= */}

            {loading && (
                <p
                    style={{
                        marginBottom: '14px',
                    }}
                >
                    Loading dashboard...
                </p>
            )}


            {/* =================================================
                DASHBOARD SUMMARY CARDS
                ================================================= */}

            <div className="dashboard-stats">

                {/* Today's appointment count */}
                <DashboardStatCard
                    value={todayAppointmentsCount}
                    label="Today's Appointments"
                />


                {/* Current waiting count */}
                <DashboardStatCard
                    value={waitingPatientsCount}
                    label="Waiting Patients"
                />


                {/* Current consultation count */}
                <DashboardStatCard
                    value={inConsultationCount}
                    label="In Consultation"
                />


                {/* Today's completed consultations */}
                <DashboardStatCard
                    value={completedTodayCount}
                    label="Completed Today"
                />

            </div>


            {/* =================================================
                CURRENT WAITING QUEUE
                Receptionist view only
                ================================================= */}

            {role === 'RECEPTIONIST' && (

                <div className="page-card">

                    <div
                        style={{
                            display: 'flex',
                            justifyContent:
                                'space-between',
                            alignItems: 'center',
                            marginBottom: '18px',
                        }}
                    >

                        <h3 style={{ margin: 0 }}>
                            Current Waiting Queue
                        </h3>


                        {/* Reload dashboard data */}
                        <button
                            className={
                                'careflow-btn ' +
                                'careflow-btn-primary'
                            }
                            onClick={() => {
                                void loadDashboardData()
                            }}
                            disabled={loading}
                        >

                            {loading
                                ? 'Refreshing...'
                                : 'Refresh'}

                        </button>

                    </div>


                    <table className="careflow-table">

                        <thead>

                        <tr>
                            <th>Token</th>
                            <th>Patient</th>
                            <th>Doctor</th>
                            <th>Priority</th>
                            <th>Status</th>
                        </tr>

                        </thead>


                        <tbody>

                        {/* No patients waiting */}
                        {!loading &&
                            waitingQueue.length === 0 && (

                                <tr>
                                    <td colSpan="5">
                                        No patients currently waiting.
                                    </td>
                                </tr>

                            )}


                        {/* Current waiting patients */}
                        {!loading &&
                            waitingQueue.map(
                                (entry) => (

                                    <tr key={entry.id}>

                                        <td>
                                            {entry.queueToken}
                                        </td>

                                        <td>
                                            {entry.patientId}
                                        </td>

                                        <td>
                                            {entry.doctorId}
                                        </td>

                                        <td>
                                            {entry.priority}
                                        </td>

                                        <td>
                                            {entry.status}
                                        </td>

                                    </tr>

                                )
                            )}

                        </tbody>

                    </table>

                </div>

            )}


            {/* =================================================
                DOCTOR ACTIVE QUEUE SUMMARY
                ================================================= */}

            {role === 'DOCTOR' && (

                <div className="page-card">

                    <div
                        style={{
                            display: 'flex',
                            justifyContent:
                                'space-between',
                            alignItems: 'center',
                            marginBottom: '18px',
                        }}
                    >

                        <h3 style={{ margin: 0 }}>
                            My Active Queue
                        </h3>


                        <button
                            className={
                                'careflow-btn ' +
                                'careflow-btn-primary'
                            }
                            onClick={() => {
                                void loadDashboardData()
                            }}
                            disabled={loading}
                        >

                            {loading
                                ? 'Refreshing...'
                                : 'Refresh'}

                        </button>

                    </div>


                    <table className="careflow-table">

                        <thead>

                        <tr>
                            <th>Token</th>
                            <th>Patient</th>
                            <th>Priority</th>
                            <th>Status</th>
                        </tr>

                        </thead>


                        <tbody>

                        {!loading &&
                            doctorQueue.length === 0 && (

                                <tr>
                                    <td colSpan="4">
                                        No patients currently in your active queue.
                                    </td>
                                </tr>

                            )}


                        {!loading &&
                            doctorQueue.map(
                                (entry) => (

                                    <tr key={entry.id}>

                                        <td>
                                            {entry.queueToken}
                                        </td>

                                        <td>
                                            {entry.patientId}
                                        </td>

                                        <td>
                                            {entry.priority}
                                        </td>

                                        <td>
                                            {entry.status}
                                        </td>

                                    </tr>

                                )
                            )}

                        </tbody>

                    </table>

                </div>

            )}

        </div>
        </Layout>
    )
}


// Export dashboard page.
export default VisitDashboard