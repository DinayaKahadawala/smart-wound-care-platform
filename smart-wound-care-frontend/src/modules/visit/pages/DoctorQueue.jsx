import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../../../common/components/Layout';

// EP03 Doctor Queue page
function DoctorQueue() {

    // =====================================================
    // AUTHENTICATION
    // =====================================================

    const token = localStorage.getItem('token')
    const navigate = useNavigate()


    // =====================================================
    // STATE
    // =====================================================

    const [doctorId, setDoctorId] = useState('D001')

    const [queueEntries, setQueueEntries] = useState([])

    const [loading, setLoading] = useState(false)

    const [error, setError] = useState('')

    const [successMessage, setSuccessMessage] = useState('')


    // =====================================================
    // SA-15 - VISIT DETAILS STATE
    // =====================================================

    const [selectedVisitEntry, setSelectedVisitEntry] =
        useState(null)

    const [visitNotes, setVisitNotes] =
        useState('')

    const [followUpRequired, setFollowUpRequired] =
        useState(false)

    const [savingVisit, setSavingVisit] =
        useState(false)

    const [recordedVisitQueueIds, setRecordedVisitQueueIds] =
        useState([])


    // =====================================================
    // SAFE ERROR MESSAGE READER
    // =====================================================

    const getErrorMessage = async (
        response,
        defaultMessage
    ) => {

        let message = defaultMessage

        try {

            const data = await response.json()

            if (data?.message) {
                message = data.message
            }

        } catch {
            // Some backend errors may have an empty body.
        }

        return message
    }


    // =====================================================
    // LOAD DOCTOR QUEUE
    // =====================================================

    const loadDoctorQueue = async (
        clearMessages = true
    ) => {

        if (clearMessages) {
            setError('')
            setSuccessMessage('')
        }


        if (!doctorId.trim()) {

            setError(
                'Please enter a Doctor ID.'
            )

            return
        }


        if (!token) {

            setQueueEntries([])

            setError(
                'Your login session is unavailable. Please log in again.'
            )

            return
        }


        setLoading(true)

        try {

            const response = await fetch(
                `http://localhost:8080/api/queue/doctor/${encodeURIComponent(
                    doctorId.trim()
                )}/waiting`,
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )


            if (!response.ok) {

                setQueueEntries([])

                const message =
                    await getErrorMessage(
                        response,
                        'Unable to load the doctor queue.'
                    )

                setError(message)

                return
            }


            const data = await response.json()

            setQueueEntries(
                Array.isArray(data)
                    ? data
                    : []
            )

        } catch (err) {

            setQueueEntries([])

            setError(
                'Could not connect to the doctor queue service.'
            )

            console.error(
                'Doctor queue loading error:',
                err
            )

        } finally {

            setLoading(false)
        }
    }


    // =====================================================
    // UPDATE QUEUE STATUS
    // =====================================================

    const updateQueueStatus = async (
        queueEntryId,
        newStatus,
        successText
    ) => {

        setError('')
        setSuccessMessage('')


        if (!token) {

            setError(
                'Your login session is unavailable. Please log in again.'
            )

            return false
        }


        try {

            const response = await fetch(
                `http://localhost:8080/api/queue/${queueEntryId}/status?status=${encodeURIComponent(
                    newStatus
                )}`,
                {
                    method: 'PUT',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )


            if (!response.ok) {

                const message =
                    await getErrorMessage(
                        response,
                        'Unable to update queue status.'
                    )

                setError(message)

                return false
            }


            setSuccessMessage(successText)


            // Reload doctor queue after status change.
            await loadDoctorQueue(false)

            return true

        } catch (err) {

            setError(
                err.message ||
                'Could not connect to the queue status service.'
            )

            console.error(
                'Queue status update error:',
                err
            )

            return false
        }
    }


    // =====================================================
    // SA-13 - START CONSULTATION
    // =====================================================

    const handleStartConsultation = async (
        queueEntryId
    ) => {

        await updateQueueStatus(
            queueEntryId,
            'IN_CONSULTATION',
            'Consultation started successfully.'
        )
    }


    // =====================================================
    // SA-15 - OPEN VISIT DETAILS FORM
    // =====================================================

    const handleOpenVisitForm = (entry) => {

        setError('')
        setSuccessMessage('')

        setSelectedVisitEntry(entry)

        setVisitNotes('')

        setFollowUpRequired(false)
    }


    // =====================================================
    // SA-15 - CLOSE VISIT DETAILS FORM
    // =====================================================

    const handleCloseVisitForm = () => {

        setSelectedVisitEntry(null)

        setVisitNotes('')

        setFollowUpRequired(false)
    }


    // =====================================================
    // SA-15 - RECORD VISIT DETAILS
    // =====================================================

    const handleRecordVisitDetails = async (
        event
    ) => {

        event.preventDefault()

        setError('')
        setSuccessMessage('')


        if (!selectedVisitEntry) {

            setError(
                'Please select a patient consultation.'
            )

            return
        }


        if (!visitNotes.trim()) {

            setError(
                'Please enter visit notes.'
            )

            return
        }


        if (visitNotes.trim().length > 1000) {

            setError(
                'Visit notes cannot exceed 1000 characters.'
            )

            return
        }


        if (!token) {

            setError(
                'Your login session is unavailable. Please log in again.'
            )

            return
        }


        setSavingVisit(true)

        try {

            const response = await fetch(
                'http://localhost:8080/api/visits',
                {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                    },

                    body: JSON.stringify({
                        queueEntryId:
                        selectedVisitEntry.id,

                        visitNotes:
                            visitNotes.trim(),

                        followUpRequired:
                        followUpRequired,
                    }),
                }
            )


            if (!response.ok) {

                const message =
                    await getErrorMessage(
                        response,
                        'Unable to record visit details.'
                    )

                setError(message)

                return
            }


            await response.json()


            setRecordedVisitQueueIds(
                (previousIds) => {

                    if (
                        previousIds.includes(
                            selectedVisitEntry.id
                        )
                    ) {
                        return previousIds
                    }

                    return [
                        ...previousIds,
                        selectedVisitEntry.id,
                    ]
                }
            )


            setSuccessMessage(
                'Visit details recorded successfully.'
            )


            handleCloseVisitForm()

        } catch (err) {

            setError(
                err.message ||
                'Could not connect to the patient visit service.'
            )

            console.error(
                'Patient visit recording error:',
                err
            )

        } finally {

            setSavingVisit(false)
        }
    }


    // =====================================================
    // CHECK WHETHER VISIT DETAILS EXIST
    // =====================================================

    const checkVisitDetailsExist = async (
        queueEntryId
    ) => {

        if (!token) {
            return false
        }


        try {

            const response = await fetch(
                `http://localhost:8080/api/visits/queue/${queueEntryId}`,
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )


            if (response.ok) {
                return true
            }


            return false

        } catch (err) {

            console.error(
                'Visit details checking error:',
                err
            )

            return false
        }
    }


    // =====================================================
    // SA-14 - COMPLETE CONSULTATION
    // =====================================================

    const handleCompleteConsultation = async (
        queueEntryId
    ) => {

        setError('')
        setSuccessMessage('')


        /*
         * Before completing the consultation, verify that
         * SA-15 visit details have been recorded.
         *
         * We check the backend instead of relying only on
         * frontend state. This means the validation still
         * works after a page refresh.
         */
        const visitExists =
            await checkVisitDetailsExist(
                queueEntryId
            )


        if (!visitExists) {

            setError(
                'Please record the patient visit details before completing the consultation.'
            )

            return
        }


        const completed =
            await updateQueueStatus(
                queueEntryId,
                'COMPLETED',
                'Consultation completed successfully.'
            )


        if (completed) {

            setRecordedVisitQueueIds(
                (previousIds) =>
                    previousIds.filter(
                        (id) =>
                            id !== queueEntryId
                    )
            )


            if (
                selectedVisitEntry?.id ===
                queueEntryId
            ) {
                handleCloseVisitForm()
            }
        }
    }


    // =====================================================
    // STATUS BADGE STYLE
    // =====================================================

    const getStatusClass = (status) => {

        switch (status) {

            case 'WAITING':
                return 'status-badge status-waiting'

            case 'CALLED':
                return 'status-badge status-available'

            case 'IN_CONSULTATION':
                return 'status-badge status-available'

            case 'COMPLETED':
                return 'status-badge status-available'

            default:
                return 'status-badge status-waiting'
        }
    }


    // =====================================================
    // ACTION COLUMN
    // =====================================================

    const renderAction = (entry) => {

        if (entry.status === 'WAITING') {

            return (
                <span>
                    Waiting
                </span>
            )
        }


        if (entry.status === 'CALLED') {

            return (
                <button
                    className="careflow-btn careflow-btn-primary"
                    onClick={() =>
                        handleStartConsultation(
                            entry.id
                        )
                    }
                >
                    Start Consultation
                </button>
            )
        }


        if (
            entry.status ===
            'IN_CONSULTATION'


        ) {

            const visitRecorded =
                recordedVisitQueueIds.includes(
                    entry.id
                )


            return (
                <div
                    style={{
                        display: 'flex',
                        gap: '8px',
                        flexWrap: 'wrap',
                    }}
                >

                    {!visitRecorded && (

                        <button
                            className="careflow-btn careflow-btn-primary"
                            onClick={() =>
                                handleOpenVisitForm(
                                    entry
                                )
                            }
                        >
                            Record Visit Details
                        </button>

                    )}


                    {visitRecorded && (

                        <span
                            style={{
                                color: '#2e914b',
                                fontWeight: '600',
                                alignSelf: 'center',
                            }}
                        >
                            Visit Recorded
                        </span>

                    )}


                    <button
                        className="careflow-btn careflow-btn-primary"
                        onClick={() =>
                            navigate(`/doctor/patients/${entry.patientId}/consultations`)
                        }
                    >
                        Consultation Record
                    </button>

                    <button
                        className="careflow-btn careflow-btn-primary"
                        onClick={() =>
                            navigate(`/patients/${entry.patientId}`)
                        }
                    >
                        Go to Wound Care
                    </button>

                    <button
                        className="careflow-btn careflow-btn-primary"
                        onClick={() =>
                            handleCompleteConsultation(
                                entry.id
                            )
                        }
                    >
                        Complete Consultation
                    </button>

                </div>
            )
        }


        if (
            entry.status ===
            'COMPLETED'
        ) {

            return (
                <span>
                    Completed
                </span>
            )
        }


        return (
            <span>
                -
            </span>
        )
    }


    // =====================================================
    // PAGE
    // =====================================================

    return (
        <Layout pageTitle="Doctor Queue" role="doctor">
            <div>

                {/* PAGE HEADING */}

                <h2 className="page-title">
                    Doctor Queue
                </h2>

                <p className="page-description">
                    View patients assigned to the doctor and manage consultation flow.
                </p>


                {/* =====================================================
                DOCTOR QUEUE SEARCH
                ===================================================== */}

                <div className="page-card">

                    <h3
                        style={{
                            marginBottom: '20px',
                        }}
                    >
                        Doctor Queue Search
                    </h3>


                    <div className="form-grid">

                        <div className="form-group">

                            <label
                                className="form-label"
                                htmlFor="doctorQueueDoctorId"
                            >
                                Doctor ID
                            </label>

                            <input
                                id="doctorQueueDoctorId"
                                className="form-input"
                                type="text"
                                placeholder="Enter doctor ID"
                                value={doctorId}
                                onChange={(event) =>
                                    setDoctorId(
                                        event.target.value
                                    )
                                }
                            />

                        </div>

                    </div>


                    <div
                        style={{
                            marginTop: '20px',
                        }}
                    >

                        <button
                            className="careflow-btn careflow-btn-primary"
                            onClick={() =>
                                loadDoctorQueue()
                            }
                            disabled={loading}
                        >
                            {
                                loading
                                    ? 'Loading...'
                                    : 'Load Doctor Queue'
                            }
                        </button>

                    </div>

                </div>


                {/* =====================================================
                CURRENT DOCTOR QUEUE
                ===================================================== */}

                <div
                    className="page-card"
                    style={{
                        marginTop: '20px',
                    }}
                >

                    <h3
                        style={{
                            marginBottom: '18px',
                        }}
                    >
                        Current Doctor Queue
                    </h3>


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


                    {successMessage && (
                        <p
                            style={{
                                color: '#2e914b',
                                marginBottom: '14px',
                            }}
                        >
                            {successMessage}
                        </p>
                    )}


                    <table className="careflow-table">

                        <thead>

                        <tr>
                            <th>Token</th>
                            <th>Patient</th>
                            <th>Doctor</th>
                            <th>Position</th>
                            <th>Priority</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>

                        </thead>


                        <tbody>

                        {loading && (
                            <tr>
                                <td colSpan="7">
                                    Loading doctor queue...
                                </td>
                            </tr>
                        )}


                        {!loading &&
                            queueEntries.length === 0 && (
                                <tr>
                                    <td colSpan="7">
                                        No patients currently available for this doctor.
                                    </td>
                                </tr>
                            )}


                        {!loading &&
                            queueEntries.map(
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
                                            {entry.queuePosition}
                                        </td>

                                        <td>
                                            {entry.priority}
                                        </td>

                                        <td>

                                        <span
                                            className={
                                                getStatusClass(
                                                    entry.status
                                                )
                                            }
                                        >
                                            {entry.status}
                                        </span>

                                        </td>


                                        <td>
                                            {
                                                renderAction(
                                                    entry
                                                )
                                            }
                                        </td>

                                    </tr>
                                )
                            )}

                        </tbody>

                    </table>

                </div>


                {/* =====================================================
                SA-15 - RECORD VISIT DETAILS FORM
                ===================================================== */}

                {selectedVisitEntry && (

                    <div
                        className="page-card"
                        style={{
                            marginTop: '20px',
                        }}
                    >

                        <h3
                            style={{
                                marginBottom: '8px',
                            }}
                        >
                            Record Visit Details
                        </h3>


                        <p
                            style={{
                                marginBottom: '20px',
                            }}
                        >
                            Record the details of the current patient consultation.
                        </p>


                        {/* PATIENT / CONSULTATION INFORMATION */}

                        <div
                            style={{
                                marginBottom: '20px',
                                padding: '14px',
                                border: '1px solid #e1e5ea',
                                borderRadius: '8px',
                            }}
                        >

                            <p>
                                <strong>
                                    Queue Token:
                                </strong>{' '}
                                {
                                    selectedVisitEntry
                                        .queueToken
                                }
                            </p>

                            <p>
                                <strong>
                                    Patient ID:
                                </strong>{' '}
                                {
                                    selectedVisitEntry
                                        .patientId
                                }
                            </p>

                            <p>
                                <strong>
                                    Doctor ID:
                                </strong>{' '}
                                {
                                    selectedVisitEntry
                                        .doctorId
                                }
                            </p>

                            <p>
                                <strong>
                                    Appointment ID:
                                </strong>{' '}
                                {
                                    selectedVisitEntry
                                        .appointmentId
                                }
                            </p>

                        </div>


                        <form
                            onSubmit={
                                handleRecordVisitDetails
                            }
                        >

                            {/* VISIT NOTES */}

                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="visitNotes"
                                >
                                    Visit Notes
                                </label>

                                <textarea
                                    id="visitNotes"
                                    className="form-input"
                                    rows="5"
                                    maxLength="1000"
                                    placeholder="Enter relevant visit details..."
                                    value={visitNotes}
                                    onChange={(event) =>
                                        setVisitNotes(
                                            event.target.value
                                        )
                                    }
                                    disabled={savingVisit}
                                    style={{
                                        resize: 'vertical',
                                    }}
                                />

                                <small
                                    style={{
                                        display: 'block',
                                        marginTop: '6px',
                                    }}
                                >
                                    {
                                        visitNotes.length
                                    } / 1000 characters
                                </small>

                            </div>


                            {/* FOLLOW-UP REQUIRED */}

                            <div
                                className="form-group"
                                style={{
                                    marginTop: '20px',
                                }}
                            >

                                <label
                                    className="form-label"
                                    htmlFor="followUpRequired"
                                >
                                    Follow-Up Required
                                </label>

                                <select
                                    id="followUpRequired"
                                    className="form-input"
                                    value={
                                        followUpRequired
                                            ? 'YES'
                                            : 'NO'
                                    }
                                    onChange={(event) =>
                                        setFollowUpRequired(
                                            event.target.value ===
                                            'YES'
                                        )
                                    }
                                    disabled={savingVisit}
                                >
                                    <option value="NO">
                                        No
                                    </option>

                                    <option value="YES">
                                        Yes
                                    </option>
                                </select>

                            </div>


                            {/* FORM ACTIONS */}

                            <div
                                style={{
                                    display: 'flex',
                                    gap: '10px',
                                    marginTop: '24px',
                                    flexWrap: 'wrap',
                                }}
                            >

                                <button
                                    type="submit"
                                    className="careflow-btn careflow-btn-primary"
                                    disabled={savingVisit}
                                >
                                    {
                                        savingVisit
                                            ? 'Saving...'
                                            : 'Save Visit Details'
                                    }
                                </button>


                                <button
                                    type="button"
                                    className="careflow-btn"
                                    onClick={
                                        handleCloseVisitForm
                                    }
                                    disabled={savingVisit}
                                >
                                    Cancel
                                </button>

                            </div>

                        </form>

                    </div>

                )}

            </div>
        </Layout>

    )
}


// Export Doctor Queue page.
export default DoctorQueue