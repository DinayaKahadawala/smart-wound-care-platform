import { useState } from 'react'
import Layout from '../../../common/components/Layout';

// EP03 Waiting Queue page
function WaitingQueue() {

    // =====================================================
    // AUTHENTICATION
    // =====================================================

    const token = localStorage.getItem('token')

    // =====================================================
    // STATE
    // =====================================================

    const [queueEntries, setQueueEntries] = useState([])
    const [skippedEntries, setSkippedEntries] = useState([])

    const [loading, setLoading] = useState(false)

    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')


    // =====================================================
    // SAFE ERROR RESPONSE READER
    // =====================================================

    const getErrorMessage = async (
        response,
        defaultMessage
    ) => {

        let errorMessage = defaultMessage

        try {

            const data = await response.json()

            if (data?.message) {
                errorMessage = data.message
            }

        } catch {
            // Some backend error responses may have no JSON body.
        }

        return errorMessage
    }


    // =====================================================
    // LOAD WAITING QUEUE
    // =====================================================

    const loadWaitingQueue = async (
        clearMessages = true
    ) => {

        if (clearMessages) {
            setError('')
            setSuccessMessage('')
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
                'http://localhost:8080/api/queue/waiting',
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )


            if (!response.ok) {

                setQueueEntries([])

                const errorMessage =
                    await getErrorMessage(
                        response,
                        'Unable to load the waiting queue.'
                    )

                setError(errorMessage)

                return
            }


            const data = await response.json()

            setQueueEntries(
                Array.isArray(data) ? data : []
            )

        } catch (err) {

            setQueueEntries([])

            setError(
                'Could not connect to the waiting queue service.'
            )

            console.error(
                'Waiting queue loading error:',
                err
            )

        } finally {

            setLoading(false)
        }
    }


    // =====================================================
    // LOAD SKIPPED PATIENTS
    // =====================================================

    const loadSkippedQueue = async (
        clearMessages = true
    ) => {

        if (clearMessages) {
            setError('')
            setSuccessMessage('')
        }

        if (!token) {

            setSkippedEntries([])

            setError(
                'Your login session is unavailable. Please log in again.'
            )

            return
        }

        setLoading(true)

        try {

            const response = await fetch(
                'http://localhost:8080/api/queue/skipped',
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )


            if (!response.ok) {

                setSkippedEntries([])

                const errorMessage =
                    await getErrorMessage(
                        response,
                        'Unable to load skipped patients.'
                    )

                setError(errorMessage)

                return
            }


            const data = await response.json()

            setSkippedEntries(
                Array.isArray(data) ? data : []
            )

        } catch (err) {

            setSkippedEntries([])

            setError(
                'Could not connect to the skipped queue service.'
            )

            console.error(
                'Skipped queue loading error:',
                err
            )

        } finally {

            setLoading(false)
        }
    }


    // =====================================================
    // LOAD BOTH QUEUE SECTIONS
    // =====================================================

    const loadAllQueues = async () => {

        setError('')
        setSuccessMessage('')

        if (!token) {

            setQueueEntries([])
            setSkippedEntries([])

            setError(
                'Your login session is unavailable. Please log in again.'
            )

            return
        }

        setLoading(true)

        try {

            // -------------------------------------------------
            // Load waiting queue
            // -------------------------------------------------

            const waitingResponse = await fetch(
                'http://localhost:8080/api/queue/waiting',
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )


            if (!waitingResponse.ok) {

                setQueueEntries([])

                const errorMessage =
                    await getErrorMessage(
                        waitingResponse,
                        'Unable to load the waiting queue.'
                    )

                throw new Error(errorMessage)
            }


            const waitingData =
                await waitingResponse.json()

            setQueueEntries(
                Array.isArray(waitingData)
                    ? waitingData
                    : []
            )


            // -------------------------------------------------
            // Load skipped queue
            // -------------------------------------------------

            const skippedResponse = await fetch(
                'http://localhost:8080/api/queue/skipped',
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )


            if (!skippedResponse.ok) {

                setSkippedEntries([])

                const errorMessage =
                    await getErrorMessage(
                        skippedResponse,
                        'Unable to load skipped patients.'
                    )

                throw new Error(errorMessage)
            }


            const skippedData =
                await skippedResponse.json()

            setSkippedEntries(
                Array.isArray(skippedData)
                    ? skippedData
                    : []
            )

        } catch (err) {

            setError(
                err.message ||
                'Could not connect to the queue service.'
            )

            console.error(
                'Queue loading error:',
                err
            )

        } finally {

            setLoading(false)
        }
    }


    // =====================================================
    // UPDATE QUEUE STATUS
    // =====================================================

    const handleStatusUpdate = async (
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

            return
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

                const errorMessage =
                    await getErrorMessage(
                        response,
                        'Unable to update queue status.'
                    )

                setError(errorMessage)

                return
            }


            /*
             * Some status update APIs may return JSON,
             * while others may return an empty successful body.
             * We therefore do not force response.json() here.
             */

            setSuccessMessage(successText)


            // Reload both queue sections after status update.
            await loadWaitingQueue(false)
            await loadSkippedQueue(false)

        } catch (err) {

            setError(
                err.message ||
                'Could not connect to the queue status service.'
            )

            console.error(
                'Queue status update error:',
                err
            )
        }
    }


    // =====================================================
    // WAITING QUEUE ACTIONS
    // =====================================================

    // WAITING -> CALLED
    const handleCallPatient = async (
        queueEntryId
    ) => {

        await handleStatusUpdate(
            queueEntryId,
            'CALLED',
            'Patient called successfully.'
        )
    }


    // WAITING -> SKIPPED
    const handleSkipPatient = async (
        queueEntryId
    ) => {

        await handleStatusUpdate(
            queueEntryId,
            'SKIPPED',
            'Patient skipped successfully.'
        )
    }


    // WAITING -> NO_SHOW
    const handleWaitingNoShow = async (
        queueEntryId
    ) => {

        await handleStatusUpdate(
            queueEntryId,
            'NO_SHOW',
            'Patient marked as no-show successfully.'
        )
    }


    // =====================================================
    // SA-11
    // REMOVE PATIENT FROM ACTIVE QUEUE
    // =====================================================

    const handleRemovePatient = async (queueEntryId) => {
        setError('')
        setSuccessMessage('')

        if (!token) {
            setError('Your login session is unavailable. Please log in again.')
            return
        }

        const confirmed = window.confirm(
            'Remove this patient from the active queue? The queue record will be kept for history.'
        )

        if (!confirmed) {
            return
        }

        try {
            const response = await fetch(
                `http://localhost:8080/api/queue/${queueEntryId}/remove`,
                {
                    method: 'PUT',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )

            if (!response.ok) {
                const errorMessage = await getErrorMessage(
                    response,
                    'Unable to remove the patient from the active queue.'
                )
                setError(errorMessage)
                return
            }

            setSuccessMessage(
                'Patient removed from the active queue successfully.'
            )

            await loadWaitingQueue(false)
            await loadSkippedQueue(false)

        } catch (err) {
            setError(
                err.message ||
                'Could not connect to the queue removal service.'
            )
            console.error('Queue removal error:', err)
        }
    }


    // =====================================================
    // SKIPPED QUEUE ACTIONS
    // =====================================================

    // SKIPPED -> WAITING
    const handleReturnToWaiting = async (
        queueEntryId
    ) => {

        await handleStatusUpdate(
            queueEntryId,
            'WAITING',
            'Patient returned to the waiting queue successfully.'
        )
    }


    // SKIPPED -> NO_SHOW
    const handleSkippedNoShow = async (
        queueEntryId
    ) => {

        await handleStatusUpdate(
            queueEntryId,
            'NO_SHOW',
            'Skipped patient marked as no-show successfully.'
        )
    }


    // =====================================================
    // PAGE UI
    // =====================================================

    return (
        <Layout pageTitle="Waiting Queue" role="receptionist">
        <div>

            {/* PAGE HEADING */}

            <h2 className="page-title">
                Waiting Queue
            </h2>

            <p className="page-description">
                View, manage, or remove patients currently waiting or temporarily skipped.
            </p>


            {/* PAGE MESSAGES */}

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


            {/* =====================================================
                CURRENT WAITING QUEUE
                ===================================================== */}

            <div className="page-card">

                <div
                    style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '18px',
                    }}
                >

                    <h3 style={{ margin: 0 }}>
                        Current Waiting Queue
                    </h3>


                    <button
                        className="careflow-btn careflow-btn-primary"
                        onClick={loadAllQueues}
                        disabled={loading}
                    >
                        {
                            loading
                                ? 'Refreshing...'
                                : 'Refresh Queue'
                        }
                    </button>

                </div>


                <table className="careflow-table">

                    <thead>

                    <tr>
                        <th>Token</th>
                        <th>Patient</th>
                        <th>Doctor</th>
                        <th>Position</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>

                    </thead>


                    <tbody>

                    {/* Loading */}
                    {loading && (
                        <tr>
                            <td colSpan="7">
                                Loading queue...
                            </td>
                        </tr>
                    )}


                    {/* Empty Waiting Queue */}
                    {!loading &&
                        queueEntries.length === 0 && (
                            <tr>
                                <td colSpan="7">
                                    No patients currently waiting.
                                </td>
                            </tr>
                        )}


                    {/* Waiting Queue Entries */}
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
                                                className="status-badge status-waiting"
                                            >
                                                {entry.status}
                                            </span>

                                    </td>


                                    <td>

                                        <div
                                            style={{
                                                display: 'flex',
                                                gap: '8px',
                                                flexWrap: 'wrap',
                                            }}
                                        >

                                            {/* CALL */}
                                            <button
                                                className="careflow-btn careflow-btn-primary"
                                                onClick={() =>
                                                    handleCallPatient(
                                                        entry.id
                                                    )
                                                }
                                            >
                                                Call Patient
                                            </button>


                                            {/* SKIP */}
                                            <button
                                                className="careflow-btn"
                                                style={{
                                                    backgroundColor:
                                                        '#f0ad4e',

                                                    color:
                                                        '#ffffff',
                                                }}
                                                onClick={() =>
                                                    handleSkipPatient(
                                                        entry.id
                                                    )
                                                }
                                            >
                                                Skip
                                            </button>


                                            {/* NO SHOW */}
                                            <button
                                                className="careflow-btn"
                                                style={{
                                                    backgroundColor:
                                                        '#c93c3c',

                                                    color:
                                                        '#ffffff',
                                                }}
                                                onClick={() =>
                                                    handleWaitingNoShow(
                                                        entry.id
                                                    )
                                                }
                                            >
                                                No Show
                                            </button>


                                            {/* SA-11 REMOVE */}
                                            <button
                                                className="careflow-btn"
                                                style={{
                                                    backgroundColor:
                                                        '#6c757d',

                                                    color:
                                                        '#ffffff',
                                                }}
                                                onClick={() =>
                                                    handleRemovePatient(
                                                        entry.id
                                                    )
                                                }
                                            >
                                                Remove
                                            </button>

                                        </div>

                                    </td>

                                </tr>
                            )
                        )}

                    </tbody>

                </table>

            </div>


            {/* =====================================================
                SKIPPED PATIENTS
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
                    Skipped Patients
                </h3>


                <table className="careflow-table">

                    <thead>

                    <tr>
                        <th>Token</th>
                        <th>Patient</th>
                        <th>Doctor</th>
                        <th>Position</th>
                        <th>Priority</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>

                    </thead>


                    <tbody>

                    {/* Loading */}
                    {loading && (
                        <tr>
                            <td colSpan="7">
                                Loading skipped patients...
                            </td>
                        </tr>
                    )}


                    {/* Empty Skipped Queue */}
                    {!loading &&
                        skippedEntries.length === 0 && (
                            <tr>
                                <td colSpan="7">
                                    No skipped patients.
                                </td>
                            </tr>
                        )}


                    {/* Skipped Queue Entries */}
                    {!loading &&
                        skippedEntries.map(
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
                                                className="status-badge"
                                                style={{
                                                    backgroundColor:
                                                        '#fff4df',

                                                    color:
                                                        '#9a6700',
                                                }}
                                            >
                                                {entry.status}
                                            </span>

                                    </td>


                                    <td>

                                        <div
                                            style={{
                                                display: 'flex',
                                                gap: '8px',
                                                flexWrap: 'wrap',
                                            }}
                                        >

                                            {/* RETURN TO WAITING */}
                                            <button
                                                className="careflow-btn careflow-btn-primary"
                                                onClick={() =>
                                                    handleReturnToWaiting(
                                                        entry.id
                                                    )
                                                }
                                            >
                                                Return to Waiting
                                            </button>


                                            {/* NO SHOW */}
                                            <button
                                                className="careflow-btn"
                                                style={{
                                                    backgroundColor:
                                                        '#c93c3c',

                                                    color:
                                                        '#ffffff',
                                                }}
                                                onClick={() =>
                                                    handleSkippedNoShow(
                                                        entry.id
                                                    )
                                                }
                                            >
                                                No Show
                                            </button>


                                            {/* SA-11 REMOVE */}
                                            <button
                                                className="careflow-btn"
                                                style={{
                                                    backgroundColor:
                                                        '#6c757d',

                                                    color:
                                                        '#ffffff',
                                                }}
                                                onClick={() =>
                                                    handleRemovePatient(
                                                        entry.id
                                                    )
                                                }
                                            >
                                                Remove
                                            </button>

                                        </div>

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


// Export Waiting Queue page.
export default WaitingQueue