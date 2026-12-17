import { useState, useEffect } from 'react'
import Layout from '../../../common/components/Layout';
import { apiClient } from '../../../common/api/apiClient';

// EP03 Doctor Availability page
function DoctorAvailability() {

    // =====================================================
    // AUTHENTICATION
    // =====================================================

    // Read the logged-in user saved by App.jsx.
    const token = localStorage.getItem('token')


    // =====================================================
    // REAL DOCTOR LIST (instead of a free-text Doctor ID box)
    // =====================================================

    // The receptionist shouldn't have to know/type a raw doctor ID by
    // memory. /api/billing/doctors already returns the real DOCTOR-role
    // staff accounts and is already reachable by RECEPTIONIST logins (it's
    // the same endpoint the invoice form's "Attending Doctor" dropdown
    // uses), so it's reused here instead of adding a new endpoint.
    const [doctors, setDoctors] = useState([])
    const [doctorsError, setDoctorsError] = useState('')

    useEffect(() => {
        let cancelled = false

        const loadDoctors = async () => {
            try {
                const res = await apiClient.getBillingDoctors()
                if (!cancelled && res?.success && Array.isArray(res.data)) {
                    setDoctors(res.data)
                }
            } catch (err) {
                if (!cancelled) {
                    setDoctorsError('Could not load the doctor list.')
                    console.error('Failed to load doctors for availability page:', err)
                }
            }
        }

        loadDoctors()

        return () => { cancelled = true }
    }, [])


    // =====================================================
    // SA-02: SEARCH DOCTOR AVAILABILITY STATE
    // =====================================================

    // Stores the Doctor ID entered by the receptionist.
    const [doctorId, setDoctorId] = useState('')

    // Stores the selected availability date.
    const [date, setDate] = useState('')

    // Stores availability records returned from Spring Boot.
    const [availability, setAvailability] = useState([])

    // Controls loading state while searching.
    const [loading, setLoading] = useState(false)

    // Stores search validation or API error messages.
    const [error, setError] = useState('')


    // =====================================================
    // SA-06: SET DOCTOR AVAILABILITY STATE
    // =====================================================

    // Stores the doctor availability form values.
    const [availabilityForm, setAvailabilityForm] = useState({
        doctorId: '',
        availableDate: '',
        startTime: '',
        endTime: '',
    })

    // Stores success message after creating availability.
    const [createSuccess, setCreateSuccess] = useState('')

    // Stores create-availability error messages.
    const [createError, setCreateError] = useState('')

    // Tracks whether availability is currently being created.
    const [creating, setCreating] = useState(false)


    // =====================================================
    // SA-02: SEARCH AVAILABILITY
    // =====================================================

    const handleSearchAvailability = async () => {

        setError('')

        // Validate required fields.
        if (!doctorId.trim() || !date) {
            setError(
                'Please enter a Doctor ID and select a date.'
            )
            return
        }

        // Check whether a login token exists.
        if (!token) {
            setError(
                'Your login session is unavailable. Please log in again.'
            )
            return
        }

        setLoading(true)

        try {

            // Call protected Spring Boot GET endpoint.
            const response = await fetch(
                `http://localhost:8080/api/doctor-availability?doctorId=${encodeURIComponent(
                    doctorId.trim()
                )}&date=${encodeURIComponent(date)}`,
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )

            // Handle unsuccessful responses safely.
            if (!response.ok) {

                let errorMessage =
                    'Unable to retrieve doctor availability.'

                try {
                    const errorData = await response.json()

                    if (errorData?.message) {
                        errorMessage = errorData.message
                    }

                } catch {
                    // Backend response may have an empty body.
                }

                throw new Error(errorMessage)
            }

            // Convert successful response to JSON.
            const data = await response.json()

            // Ensure the state receives an array.
            setAvailability(
                Array.isArray(data) ? data : []
            )

        } catch (err) {

            setAvailability([])

            setError(
                err.message ||
                'Could not connect to the doctor availability service.'
            )

            console.error(
                'Doctor availability search error:',
                err
            )

        } finally {

            setLoading(false)
        }
    }


    // =====================================================
    // SA-06: FORM CHANGE HANDLER
    // =====================================================

    const handleAvailabilityFormChange = (event) => {

        const { name, value } = event.target

        setAvailabilityForm((previousData) => ({
            ...previousData,
            [name]: value,
        }))
    }


    // =====================================================
    // SA-06: CREATE DOCTOR AVAILABILITY
    // =====================================================

    const handleCreateAvailability = async (event) => {

        event.preventDefault()

        setCreateError('')
        setCreateSuccess('')

        // Validate required fields.
        if (
            !availabilityForm.doctorId.trim() ||
            !availabilityForm.availableDate ||
            !availabilityForm.startTime ||
            !availabilityForm.endTime
        ) {
            setCreateError(
                'Please complete all availability fields.'
            )
            return
        }

        // Validate that start time is earlier than end time.
        if (
            availabilityForm.startTime >=
            availabilityForm.endTime
        ) {
            setCreateError(
                'Start time must be earlier than end time.'
            )
            return
        }

        // Make sure the user is authenticated.
        if (!token) {
            setCreateError(
                'Your login session is unavailable. Please log in again.'
            )
            return
        }

        setCreating(true)

        try {

            // Send data to protected Spring Boot POST endpoint.
            const response = await fetch(
                'http://localhost:8080/api/doctor-availability',
                {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                    },

                    body: JSON.stringify({
                        doctorId:
                            availabilityForm.doctorId.trim(),

                        availableDate:
                        availabilityForm.availableDate,

                        startTime:
                        availabilityForm.startTime,

                        endTime:
                        availabilityForm.endTime,
                    }),
                }
            )

            // Handle backend errors BEFORE parsing success JSON.
            if (!response.ok) {

                let errorMessage =
                    'Unable to create doctor availability.'

                try {

                    const errorData =
                        await response.json()

                    if (errorData?.message) {
                        errorMessage =
                            errorData.message
                    }

                } catch {
                    // Some errors such as 403 may have an empty body.
                }

                throw new Error(errorMessage)
            }

            // Successful response should contain the created record.
            const responseData =
                await response.json()

            setCreateSuccess(
                `Availability created successfully for ${responseData.doctorId}.`
            )

            // Clear form after success.
            setAvailabilityForm({
                doctorId: '',
                availableDate: '',
                startTime: '',
                endTime: '',
            })

        } catch (err) {

            setCreateError(
                err.message ||
                'Unable to create doctor availability.'
            )

            console.error(
                'Doctor availability creation error:',
                err
            )

        } finally {

            setCreating(false)
        }
    }


    return (
        <Layout pageTitle="Doctor Availability" role="receptionist">
            <div>

                {/* =====================================================
                PAGE HEADER
                ===================================================== */}

                <h2 className="page-title">
                    Doctor Availability
                </h2>

                <p className="page-description">
                    Manage doctor schedules and search availability before creating an appointment.
                </p>


                {/* =====================================================
                SA-06: SET DOCTOR AVAILABILITY
                ===================================================== */}

                <div className="page-card">

                    <h3 style={{ marginBottom: '20px' }}>
                        Set Doctor Availability
                    </h3>

                    <form onSubmit={handleCreateAvailability}>

                        <div className="form-grid">

                            {/* Doctor ID */}
                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="createDoctorId"
                                >
                                    Doctor
                                </label>

                                <select
                                    id="createDoctorId"
                                    name="doctorId"
                                    className="form-input"
                                    value={
                                        availabilityForm.doctorId
                                    }
                                    onChange={
                                        handleAvailabilityFormChange
                                    }
                                >
                                    <option value="">
                                        Select a doctor
                                    </option>

                                    {doctors.map((doc) => (
                                        <option key={doc.id} value={doc.id}>
                                            {doc.fullName}
                                        </option>
                                    ))}
                                </select>

                                {doctorsError && (
                                    <p style={{ color: '#c93c3c', fontSize: '0.8rem', marginTop: '4px' }}>
                                        {doctorsError}
                                    </p>
                                )}

                            </div>


                            {/* Available Date */}
                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="createAvailableDate"
                                >
                                    Available Date
                                </label>

                                <input
                                    id="createAvailableDate"
                                    name="availableDate"
                                    className="form-input"
                                    type="date"
                                    value={
                                        availabilityForm.availableDate
                                    }
                                    onChange={
                                        handleAvailabilityFormChange
                                    }
                                />

                            </div>


                            {/* Start Time */}
                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="startTime"
                                >
                                    Start Time
                                </label>

                                <select
                                    id="startTime"
                                    name="startTime"
                                    className="form-input"
                                    value={
                                        availabilityForm.startTime
                                    }
                                    onChange={
                                        handleAvailabilityFormChange
                                    }
                                >
                                    <option value="">
                                        Select start time
                                    </option>

                                    <option value="08:00">08:00 AM</option>
                                    <option value="08:30">08:30 AM</option>
                                    <option value="09:00">09:00 AM</option>
                                    <option value="09:30">09:30 AM</option>
                                    <option value="10:00">10:00 AM</option>
                                    <option value="10:30">10:30 AM</option>
                                    <option value="11:00">11:00 AM</option>
                                    <option value="11:30">11:30 AM</option>
                                    <option value="12:00">12:00 PM</option>
                                    <option value="12:30">12:30 PM</option>
                                    <option value="13:00">01:00 PM</option>
                                    <option value="13:30">01:30 PM</option>
                                    <option value="14:00">02:00 PM</option>
                                    <option value="14:30">02:30 PM</option>
                                    <option value="15:00">03:00 PM</option>
                                    <option value="15:30">03:30 PM</option>
                                    <option value="16:00">04:00 PM</option>
                                    <option value="16:30">04:30 PM</option>
                                    <option value="17:00">05:00 PM</option>
                                </select>

                            </div>


                            {/* End Time */}
                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="endTime"
                                >
                                    End Time
                                </label>

                                <select
                                    id="endTime"
                                    name="endTime"
                                    className="form-input"
                                    value={
                                        availabilityForm.endTime
                                    }
                                    onChange={
                                        handleAvailabilityFormChange
                                    }
                                >
                                    <option value="">
                                        Select end time
                                    </option>

                                    <option value="08:30">08:30 AM</option>
                                    <option value="09:00">09:00 AM</option>
                                    <option value="09:30">09:30 AM</option>
                                    <option value="10:00">10:00 AM</option>
                                    <option value="10:30">10:30 AM</option>
                                    <option value="11:00">11:00 AM</option>
                                    <option value="11:30">11:30 AM</option>
                                    <option value="12:00">12:00 PM</option>
                                    <option value="12:30">12:30 PM</option>
                                    <option value="13:00">01:00 PM</option>
                                    <option value="13:30">01:30 PM</option>
                                    <option value="14:00">02:00 PM</option>
                                    <option value="14:30">02:30 PM</option>
                                    <option value="15:00">03:00 PM</option>
                                    <option value="15:30">03:30 PM</option>
                                    <option value="16:00">04:00 PM</option>
                                    <option value="16:30">04:30 PM</option>
                                    <option value="17:00">05:00 PM</option>
                                    <option value="17:30">05:30 PM</option>
                                </select>

                            </div>

                        </div>


                        {/* Create availability error */}
                        {createError && (
                            <p
                                style={{
                                    color: '#c93c3c',
                                    marginTop: '16px',
                                }}
                            >
                                {createError}
                            </p>
                        )}


                        {/* Create availability success */}
                        {createSuccess && (
                            <p
                                style={{
                                    color: '#2e914b',
                                    marginTop: '16px',
                                }}
                            >
                                {createSuccess}
                            </p>
                        )}


                        {/* Set availability button */}
                        <div style={{ marginTop: '20px' }}>

                            <button
                                type="submit"
                                className="careflow-btn careflow-btn-primary"
                                disabled={creating}
                            >
                                {
                                    creating
                                        ? 'Saving...'
                                        : 'Set Availability'
                                }
                            </button>

                        </div>

                    </form>

                </div>


                {/* =====================================================
                SA-02: SEARCH DOCTOR AVAILABILITY
                ===================================================== */}

                <div
                    className="page-card"
                    style={{ marginTop: '20px' }}
                >

                    <h3 style={{ marginBottom: '20px' }}>
                        Search Doctor Schedule
                    </h3>

                    <div className="form-grid">

                        {/* Search Doctor ID */}
                        <div className="form-group">

                            <label
                                className="form-label"
                                htmlFor="doctorId"
                            >
                                Doctor
                            </label>

                            <select
                                id="doctorId"
                                className="form-input"
                                value={doctorId}
                                onChange={(event) =>
                                    setDoctorId(
                                        event.target.value
                                    )
                                }
                            >
                                <option value="">
                                    Select a doctor
                                </option>

                                {doctors.map((doc) => (
                                    <option key={doc.id} value={doc.id}>
                                        {doc.fullName}
                                    </option>
                                ))}
                            </select>

                        </div>


                        {/* Search Date */}
                        <div className="form-group">

                            <label
                                className="form-label"
                                htmlFor="availabilityDate"
                            >
                                Date
                            </label>

                            <input
                                id="availabilityDate"
                                className="form-input"
                                type="date"
                                value={date}
                                onChange={(event) =>
                                    setDate(
                                        event.target.value
                                    )
                                }
                            />

                        </div>

                    </div>


                    {/* Search button */}
                    <div style={{ marginTop: '20px' }}>

                        <button
                            className="careflow-btn careflow-btn-primary"
                            onClick={
                                handleSearchAvailability
                            }
                            disabled={loading}
                        >
                            {
                                loading
                                    ? 'Searching...'
                                    : 'Search Availability'
                            }
                        </button>

                    </div>

                </div>


                {/* =====================================================
                AVAILABILITY RESULTS
                ===================================================== */}

                <div
                    className="page-card"
                    style={{ marginTop: '20px' }}
                >

                    <h3 style={{ marginBottom: '18px' }}>
                        Available Schedule
                    </h3>


                    {/* Loading message */}
                    {loading && (
                        <p style={{ marginBottom: '12px' }}>
                            Loading doctor availability...
                        </p>
                    )}


                    {/* Search error message */}
                    {error && (
                        <p
                            style={{
                                color: '#c93c3c',
                                marginBottom: '12px',
                            }}
                        >
                            {error}
                        </p>
                    )}


                    {/* Availability table */}
                    <table className="careflow-table">

                        <thead>

                        <tr>
                            <th>Doctor</th>
                            <th>Date</th>
                            <th>Start Time</th>
                            <th>End Time</th>
                            <th>Status</th>
                        </tr>

                        </thead>


                        <tbody>

                        {/* Empty table message */}
                        {!loading &&
                            availability.length === 0 && (
                                <tr>
                                    <td colSpan="5">
                                        Search for a doctor and date to view availability.
                                    </td>
                                </tr>
                            )}


                        {/* Display backend availability records */}
                        {availability.map(
                            (schedule) => (

                                <tr key={schedule.id}>

                                    <td>
                                        {
                                            doctors.find((doc) => String(doc.id) === String(schedule.doctorId))
                                                ?.fullName || `Doctor #${schedule.doctorId}`
                                        }
                                    </td>

                                    <td>
                                        {schedule.availableDate}
                                    </td>

                                    <td>
                                        {schedule.startTime}
                                    </td>

                                    <td>
                                        {schedule.endTime}
                                    </td>

                                    <td>

                                        <span
                                            className={
                                                schedule.available
                                                    ? 'badge badge-success'
                                                    : 'badge badge-danger'
                                            }
                                        >
                                            {
                                                schedule.available
                                                    ? 'AVAILABLE'
                                                    : 'UNAVAILABLE'
                                            }
                                        </span>

                                    </td>

                                </tr>
                            )
                        )}

                        </tbody>

                    </table>

                </div>

            </div>
        </Layout>
    )
}


// Export Doctor Availability page.
export default DoctorAvailability