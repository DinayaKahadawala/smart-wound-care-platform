import { useState } from 'react'
import Layout from '../../../common/components/Layout';

// EP03 Patient Check-In page
function PatientCheckIn() {

    // =====================================================
    // AUTHENTICATION
    // =====================================================

    const token = localStorage.getItem('token')


    // =====================================================
    // STATE
    // =====================================================

    // Appointment ID entered by receptionist.
    const [appointmentId, setAppointmentId] = useState('')

    // Appointment retrieved from backend.
    const [appointment, setAppointment] = useState(null)

    // Queue priority.
    const [priority, setPriority] = useState('NORMAL')

    // Messages.
    const [successMessage, setSuccessMessage] = useState('')
    const [error, setError] = useState('')

    // Loading states.
    const [searching, setSearching] = useState(false)
    const [checkingIn, setCheckingIn] = useState(false)

    // Queue result.
    const [queueEntry, setQueueEntry] = useState(null)


    // =====================================================
    // FIND APPOINTMENT
    // =====================================================

    const handleFindAppointment = async () => {

        setError('')
        setSuccessMessage('')
        setAppointment(null)
        setQueueEntry(null)

        const appointmentIdNumber =
            Number(appointmentId)

        // Validate Appointment ID.
        if (
            !Number.isInteger(appointmentIdNumber) ||
            appointmentIdNumber <= 0
        ) {
            setError(
                'Please enter a valid positive Appointment ID.'
            )
            return
        }

        // Make sure user is authenticated.
        if (!token) {
            setError(
                'Your login session is unavailable. Please log in again.'
            )
            return
        }

        setSearching(true)

        try {

            const response = await fetch(
                `http://localhost:8080/api/appointments/${appointmentIdNumber}`,
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )

            if (!response.ok) {

                let errorMessage =
                    'Unable to find appointment.'

                try {

                    const errorData =
                        await response.json()

                    if (errorData?.message) {
                        errorMessage =
                            errorData.message
                    }

                } catch {
                    // Backend may return an empty error body.
                }

                throw new Error(errorMessage)
            }

            const responseData =
                await response.json()

            setAppointment(responseData)

        } catch (err) {

            setError(
                err.message ||
                'Unable to find appointment.'
            )

            console.error(
                'Appointment lookup error:',
                err
            )

        } finally {

            setSearching(false)
        }
    }


    // =====================================================
    // CHECK-IN PATIENT
    // =====================================================

    const handleCheckIn = async () => {

        setError('')
        setSuccessMessage('')
        setQueueEntry(null)

        // Appointment must be loaded first.
        if (!appointment) {
            setError(
                'Please find the appointment before checking in.'
            )
            return
        }

        // Only scheduled appointments should proceed
        // to the normal check-in flow.
        if (appointment.status !== 'SCHEDULED') {
            setError(
                `Appointment cannot be checked in because its status is ${appointment.status}.`
            )
            return
        }

        if (!token) {
            setError(
                'Your login session is unavailable. Please log in again.'
            )
            return
        }

        setCheckingIn(true)

        try {

            // Patient and doctor are taken directly from
            // the selected appointment.
            const requestBody = {

                patientId:
                appointment.patientId,

                doctorId:
                appointment.doctorId,

                appointmentId:
                appointment.id,

                priority:
                priority,
            }

            const response = await fetch(
                'http://localhost:8080/api/queue/check-in',
                {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                    },

                    body: JSON.stringify(requestBody),
                }
            )

            if (!response.ok) {

                let errorMessage =
                    'Unable to check in patient.'

                try {

                    const errorData =
                        await response.json()

                    if (errorData?.message) {
                        errorMessage =
                            errorData.message
                    }

                } catch {
                    // Backend may return an empty error body.
                }

                throw new Error(errorMessage)
            }

            const responseData =
                await response.json()

            setQueueEntry(responseData)

            setSuccessMessage(
                'Patient checked in successfully.'
            )

        } catch (err) {

            setError(
                err.message ||
                'Unable to check in patient.'
            )

            console.error(
                'Patient check-in error:',
                err
            )

        } finally {

            setCheckingIn(false)
        }
    }


    // =====================================================
    // CHANGE APPOINTMENT
    // =====================================================

    const handleAppointmentIdChange = (event) => {

        setAppointmentId(event.target.value)

        // If receptionist changes the Appointment ID,
        // previously loaded appointment must no longer
        // be considered selected.
        setAppointment(null)
        setQueueEntry(null)
        setSuccessMessage('')
        setError('')
    }


    // =====================================================
    // UI
    // =====================================================

    return (
        <Layout pageTitle="Patient Check-In" role="receptionist">
        <div>

            {/* =====================================================
                PAGE HEADER
                ===================================================== */}

            <h2 className="page-title">
                Patient Check-In
            </h2>

            <p className="page-description">
                Find today's appointment and confirm the patient's arrival.
            </p>


            {/* =====================================================
                FIND APPOINTMENT
                ===================================================== */}

            <div className="page-card">

                <h3 style={{ marginBottom: '20px' }}>
                    Find Appointment
                </h3>

                <div className="form-group">

                    <label
                        className="form-label"
                        htmlFor="appointmentId"
                    >
                        Appointment ID
                    </label>

                    <input
                        id="appointmentId"
                        className="form-input"
                        type="number"
                        min="1"
                        step="1"
                        placeholder="Enter appointment ID"
                        value={appointmentId}
                        onChange={handleAppointmentIdChange}
                    />

                </div>

                <div style={{ marginTop: '20px' }}>

                    <button
                        type="button"
                        className="careflow-btn careflow-btn-primary"
                        onClick={handleFindAppointment}
                        disabled={searching}
                    >
                        {
                            searching
                                ? 'Finding...'
                                : 'Find Appointment'
                        }
                    </button>

                </div>


                {/* Error */}
                {error && (
                    <p
                        style={{
                            color: '#c93c3c',
                            marginTop: '16px',
                        }}
                    >
                        {error}
                    </p>
                )}


                {/* Success */}
                {successMessage && (
                    <p
                        style={{
                            color: '#2e914b',
                            marginTop: '16px',
                        }}
                    >
                        {successMessage}
                    </p>
                )}

            </div>


            {/* =====================================================
                APPOINTMENT DETAILS
                ===================================================== */}

            {appointment && (

                <div
                    className="page-card"
                    style={{ marginTop: '20px' }}
                >

                    <h3 style={{ marginBottom: '20px' }}>
                        Appointment Details
                    </h3>

                    <div className="form-grid">

                        <div className="form-group">

                            <label className="form-label">
                                Patient ID
                            </label>

                            <input
                                className="form-input"
                                type="text"
                                value={appointment.patientId || ''}
                                readOnly
                            />

                        </div>


                        <div className="form-group">

                            <label className="form-label">
                                Doctor ID
                            </label>

                            <input
                                className="form-input"
                                type="text"
                                value={appointment.doctorId || ''}
                                readOnly
                            />

                        </div>


                        <div className="form-group">

                            <label className="form-label">
                                Appointment Date
                            </label>

                            <input
                                className="form-input"
                                type="text"
                                value={
                                    appointment.appointmentDate || ''
                                }
                                readOnly
                            />

                        </div>


                        <div className="form-group">

                            <label className="form-label">
                                Appointment Time
                            </label>

                            <input
                                className="form-input"
                                type="text"
                                value={
                                    appointment.appointmentTime || ''
                                }
                                readOnly
                            />

                        </div>


                        <div className="form-group">

                            <label className="form-label">
                                Appointment Type
                            </label>

                            <input
                                className="form-input"
                                type="text"
                                value={
                                    appointment.appointmentType || ''
                                }
                                readOnly
                            />

                        </div>


                        <div className="form-group">

                            <label className="form-label">
                                Appointment Status
                            </label>

                            <input
                                className="form-input"
                                type="text"
                                value={appointment.status || ''}
                                readOnly
                            />

                        </div>


                        <div className="form-group">

                            <label
                                className="form-label"
                                htmlFor="priority"
                            >
                                Queue Priority
                            </label>

                            <select
                                id="priority"
                                className="form-input"
                                value={priority}
                                onChange={(event) =>
                                    setPriority(event.target.value)
                                }
                            >

                                <option value="NORMAL">
                                    Normal
                                </option>

                                <option value="URGENT">
                                    Urgent
                                </option>

                            </select>

                        </div>

                    </div>


                    <div style={{ marginTop: '20px' }}>

                        <button
                            type="button"
                            className="careflow-btn careflow-btn-primary"
                            onClick={handleCheckIn}
                            disabled={
                                checkingIn ||
                                appointment.status !== 'SCHEDULED'
                            }
                        >

                            {
                                checkingIn
                                    ? 'Checking In...'
                                    : 'Check In Patient'
                            }

                        </button>

                    </div>

                </div>
            )}


            {/* =====================================================
                QUEUE DETAILS
                ===================================================== */}

            {queueEntry && (

                <div
                    className="page-card"
                    style={{ marginTop: '20px' }}
                >

                    <h3 style={{ marginBottom: '18px' }}>
                        Queue Details
                    </h3>

                    <p>
                        <strong>Queue Token:</strong>{' '}
                        {queueEntry.queueToken}
                    </p>

                    <p>
                        <strong>Queue Position:</strong>{' '}
                        {queueEntry.queuePosition}
                    </p>

                    <p>
                        <strong>Patient ID:</strong>{' '}
                        {queueEntry.patientId}
                    </p>

                    <p>
                        <strong>Doctor ID:</strong>{' '}
                        {queueEntry.doctorId}
                    </p>

                    <p>
                        <strong>Priority:</strong>{' '}
                        {queueEntry.priority}
                    </p>

                    <p>
                        <strong>Status:</strong>{' '}
                        {queueEntry.status}
                    </p>

                </div>
            )}

        </div>
        </Layout>
    )
}

export default PatientCheckIn