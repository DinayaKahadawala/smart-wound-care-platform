import { useEffect, useState } from 'react'
import Layout from '../../../common/components/Layout';
import { useSearchParams } from 'react-router-dom';

// EP03 Appointment Management page
function AppointmentManagement() {

    // =====================================================
    // AUTHENTICATION
    // =====================================================

    const token = localStorage.getItem('token')


    // =====================================================
    // APPOINTMENT FORM STATE
    // =====================================================

    const [formData, setFormData] = useState({
        patientId: '',
        doctorId: '',
        appointmentDate: '',
        appointmentTime: '',
        appointmentType: 'STANDARD',
        reason: '',
    })
    const [patientOptions, setPatientOptions] = useState([])

    const [doctorAppointments, setDoctorAppointments] = useState([])

    const [error, setError] = useState('')
    const [successMessage, setSuccessMessage] = useState('')

    const [loading, setLoading] = useState(false)
    const [loadingSlots, setLoadingSlots] = useState(false)


    // =====================================================
    // TODAY'S APPOINTMENTS + CHECK-IN STATE
    // =====================================================

    const [todayAppointments, setTodayAppointments] = useState([])
    const [loadingTodayAppointments, setLoadingTodayAppointments] =
        useState(false)

    const [selectedAppointment, setSelectedAppointment] =
        useState(null)

    const [queuePriority, setQueuePriority] =
        useState('NORMAL')

    const [checkingIn, setCheckingIn] =
        useState(false)

    const [checkInError, setCheckInError] =
        useState('')

    const [checkInSuccess, setCheckInSuccess] =
        useState('')


    // =====================================================
    // SA-03 RESCHEDULE APPOINTMENT STATE
    // =====================================================

    const [selectedRescheduleAppointment, setSelectedRescheduleAppointment] =
        useState(null)

    const [rescheduleForm, setRescheduleForm] = useState({
        appointmentDate: '',
        appointmentTime: '',
        rescheduleReason: '',
    })

    const [rescheduleDoctorAppointments, setRescheduleDoctorAppointments] =
        useState([])

    const [loadingRescheduleSlots, setLoadingRescheduleSlots] =
        useState(false)

    const [rescheduling, setRescheduling] =
        useState(false)

    const [rescheduleError, setRescheduleError] =
        useState('')

    const [rescheduleSuccess, setRescheduleSuccess] =
        useState('')


    // =====================================================
    // SA-04 CANCEL APPOINTMENT STATE
    // =====================================================

    const [selectedCancelAppointment, setSelectedCancelAppointment] =
        useState(null)

    const [cancellationReason, setCancellationReason] =
        useState('')

    const [cancelling, setCancelling] =
        useState(false)

    const [cancelError, setCancelError] =
        useState('')

    const [cancelSuccess, setCancelSuccess] =
        useState('')


    // =====================================================
    // SA-05 APPOINTMENT CALENDAR STATE
    // =====================================================

    const [calendarDate, setCalendarDate] = useState('')
    const [calendarAppointments, setCalendarAppointments] = useState([])
    const [loadingCalendar, setLoadingCalendar] = useState(false)
    const [calendarError, setCalendarError] = useState('')


    // =====================================================
    // SA-16 FOLLOW-UP APPOINTMENT STATE
    // =====================================================

    const [followUpVisits, setFollowUpVisits] = useState([])
    const [loadingFollowUpVisits, setLoadingFollowUpVisits] = useState(false)
    const [followUpError, setFollowUpError] = useState('')
    const [selectedFollowUpVisit, setSelectedFollowUpVisit] = useState(null)

    // =====================================================
// EP02 FOLLOW-UP HANDOFF STATE
// =====================================================

    const [searchParams] = useSearchParams()
    const [incomingFollowUp, setIncomingFollowUp] = useState(null)

    useEffect(() => {
        const followUpId = searchParams.get('followUpId')

        if (!followUpId) {
            return
        }

        setIncomingFollowUp({
            followUpId,
            recommendedDate: searchParams.get('recommendedDate') || '',
        })

        setFormData((prev) => ({
            ...prev,
            patientId: searchParams.get('patientId') || '',
            doctorId: searchParams.get('doctorId') || '',
            appointmentType: 'FOLLOW_UP',
        }))
        // Runs once on mount to read the incoming link from EP02.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])


    // =====================================================
    // TIME SLOTS
    // =====================================================

    const timeSlots = [
        { value: '08:00', label: '08:00 AM' },
        { value: '08:30', label: '08:30 AM' },
        { value: '09:00', label: '09:00 AM' },
        { value: '09:30', label: '09:30 AM' },
        { value: '10:00', label: '10:00 AM' },
        { value: '10:30', label: '10:30 AM' },
        { value: '11:00', label: '11:00 AM' },
        { value: '11:30', label: '11:30 AM' },
        { value: '12:00', label: '12:00 PM' },
        { value: '12:30', label: '12:30 PM' },
        { value: '13:00', label: '01:00 PM' },
        { value: '13:30', label: '01:30 PM' },
        { value: '14:00', label: '02:00 PM' },
        { value: '14:30', label: '02:30 PM' },
        { value: '15:00', label: '03:00 PM' },
        { value: '15:30', label: '03:30 PM' },
        { value: '16:00', label: '04:00 PM' },
        { value: '16:30', label: '04:30 PM' },
        { value: '17:00', label: '05:00 PM' },
    ]


    const loadPatientOptions = async () => {
        if (!token) return
        try {
            const response = await fetch('http://localhost:8080/api/patients', {
                headers: { 'Authorization': `Bearer ${token}` },
            })
            if (!response.ok) return
            const data = await response.json()
            setPatientOptions(Array.isArray(data?.data) ? data.data : [])
        } catch (err) {
            console.error('Error loading patients:', err)
        }
    }

    // Real DOCTOR-role staff accounts, so "Doctor ID" fields become a
    // dropdown of actual doctors instead of a free-text box the receptionist
    // has to fill in from memory. Reuses /api/billing/doctors, which is
    // already reachable by a RECEPTIONIST login (same endpoint the invoice
    // form's "Attending Doctor" dropdown uses).
    const [doctorOptions, setDoctorOptions] = useState([])

    const loadDoctorOptions = async () => {
        if (!token) return
        try {
            const response = await fetch('http://localhost:8080/api/billing/doctors', {
                headers: { 'Authorization': `Bearer ${token}` },
            })
            if (!response.ok) return
            const data = await response.json()
            setDoctorOptions(Array.isArray(data?.data) ? data.data : [])
        } catch (err) {
            console.error('Error loading doctors:', err)
        }
    }

    // Resolves a stored doctorId back to the doctor's name wherever it's
    // only displayed (tables, read-only fields) rather than picked from
    // the dropdown above.
    const getDoctorLabel = (id) => {
        if (!id) return ''
        const match = doctorOptions.find((d) => String(d.id) === String(id))
        return match ? match.fullName : `Doctor #${id}`
    }

    useEffect(() => {
        loadPatientOptions()
        loadDoctorOptions()
    }, [])


    // =====================================================
    // LOAD TODAY'S APPOINTMENTS
    // =====================================================

    const loadTodayAppointments = async () => {

        if (!token) {
            return
        }

        setLoadingTodayAppointments(true)

        try {

            const response = await fetch(
                'http://localhost:8080/api/appointments/today',
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )

            if (!response.ok) {
                console.error(
                    "Unable to load today's appointments."
                )

                setTodayAppointments([])
                return
            }

            const responseData =
                await response.json()

            setTodayAppointments(
                Array.isArray(responseData)
                    ? responseData
                    : []
            )

        } catch (loadError) {

            console.error(
                "Today's appointment loading error:",
                loadError
            )

        } finally {

            setLoadingTodayAppointments(false)
        }
    }


    // =====================================================
    // LOAD TODAY'S APPOINTMENTS WHEN PAGE OPENS
    // =====================================================

    useEffect(() => {

        if (token) {
            // Initial page load intentionally refreshes server data.
            // eslint-disable-next-line react-hooks/set-state-in-effect
            void loadTodayAppointments()
        }

        // Token remains unchanged during this page session.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])


    // =====================================================
    // SA-05
    // LOAD APPOINTMENTS FOR SELECTED CALENDAR DATE
    // =====================================================

    const loadCalendarAppointments = async (selectedDate) => {

        setCalendarError('')
        setCalendarAppointments([])

        if (!selectedDate) {
            return
        }

        if (!token) {
            setCalendarError(
                'Your login session is unavailable. Please log in again.'
            )
            return
        }

        setLoadingCalendar(true)

        try {

            const response = await fetch(
                `http://localhost:8080/api/appointments/date?date=${selectedDate}`,
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )

            if (!response.ok) {

                setCalendarAppointments([])

                setCalendarError(
                    'Unable to load appointments for the selected date.'
                )

                return
            }

            const responseData =
                await response.json()

            const appointments =
                Array.isArray(responseData)
                    ? responseData
                    : []

            setCalendarAppointments(
                [...appointments].sort((first, second) =>
                    (first.appointmentTime ?? '')
                        .localeCompare(second.appointmentTime ?? '')
                )
            )

        } catch (loadError) {

            console.error(
                'Appointment calendar loading error:',
                loadError
            )

            setCalendarAppointments([])

            setCalendarError(
                'Unable to load appointments for the selected date.'
            )

        } finally {

            setLoadingCalendar(false)
        }
    }


// =====================================================
// SA-05
// CALENDAR DATE CHANGE
// =====================================================

    const handleCalendarDateChange = async (event) => {

        const selectedDate =
            event.target.value

        setCalendarDate(selectedDate)

        await loadCalendarAppointments(
            selectedDate
        )
    }


// =====================================================
// SA-16
// LOAD VISITS REQUIRING FOLLOW-UP
// =====================================================

    const loadFollowUpVisits = async () => {

        setFollowUpError('')

        if (!token) {
            setFollowUpVisits([])
            return
        }

        setLoadingFollowUpVisits(true)

        try {

            const response = await fetch(
                'http://localhost:8080/api/visits/follow-up-required',
                {
                    method: 'GET',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )

            if (!response.ok) {
                setFollowUpVisits([])
                setFollowUpError(
                    'Unable to load visits requiring follow-up.'
                )
                return
            }

            const responseData = await response.json()

            setFollowUpVisits(
                Array.isArray(responseData)
                    ? responseData
                    : []
            )

        } catch (loadError) {

            console.error(
                'Follow-up visit loading error:',
                loadError
            )

            setFollowUpVisits([])
            setFollowUpError(
                'Unable to load visits requiring follow-up.'
            )

        } finally {
            setLoadingFollowUpVisits(false)
        }
    }


// =====================================================
// SA-16
// LOAD FOLLOW-UP VISITS WHEN PAGE OPENS
// =====================================================

    useEffect(() => {

        if (token) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            void loadFollowUpVisits()
        }

        // Token remains unchanged during this page session.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token])


// =====================================================
// SA-16
// SELECT VISIT FOR FOLLOW-UP SCHEDULING
// =====================================================

    const handleSelectFollowUpVisit = (visit) => {

        setSelectedFollowUpVisit(visit)

        setFormData({
            patientId: visit.patientId ?? '',
            doctorId: visit.doctorId ?? '',
            appointmentDate: '',
            appointmentTime: '',
            appointmentType: 'FOLLOW_UP',
            reason: 'Follow-up appointment',
        })

        setDoctorAppointments([])
        setError('')
        setSuccessMessage('')

        window.scrollTo({
            top: 0,
            behavior: 'smooth',
        })
    }


// =====================================================
// SA-16
// CANCEL FOLLOW-UP SELECTION
// =====================================================

    const handleCancelFollowUpSelection = () => {

        setSelectedFollowUpVisit(null)
        setDoctorAppointments([])
        setError('')
        setSuccessMessage('')

        setFormData({
            patientId: '',
            doctorId: '',
            appointmentDate: '',
            appointmentTime: '',
            appointmentType: 'STANDARD',
            reason: '',
        })
    }


// =====================================================
// NORMAL FORM CHANGE
// =====================================================

    const handleChange = (event) => {

        const { name, value } = event.target

        setFormData({
            ...formData,
            [name]: value,
        })

        setError('')
        setSuccessMessage('')
    }


// =====================================================
// DOCTOR ID CHANGE
// =====================================================

    const handleDoctorChange = (event) => {

        const value = event.target.value

        setFormData({
            ...formData,
            doctorId: value,
            appointmentTime: '',
        })

        setDoctorAppointments([])

        setError('')
        setSuccessMessage('')
    }


// =====================================================
// DATE CHANGE
// =====================================================

    const handleDateChange = async (event) => {

        const selectedDate =
            event.target.value

        const updatedForm = {
            ...formData,
            appointmentDate: selectedDate,
            appointmentTime: '',
        }

        setFormData(updatedForm)

        setDoctorAppointments([])
        setError('')
        setSuccessMessage('')

        if (
            !updatedForm.doctorId.trim() ||
            !selectedDate
        ) {
            return
        }

        await loadDoctorAppointments(
            updatedForm.doctorId,
            selectedDate
        )
    }


// =====================================================
// LOAD DOCTOR APPOINTMENTS
// USED FOR BOOKED SLOT FREEZING
// =====================================================

    const loadDoctorAppointments = async (
        doctorId,
        appointmentDate
    ) => {

        if (!token) {

            setError(
                'Your login session is unavailable. Please log in again.'
            )

            return
        }

        setLoadingSlots(true)

        try {

            const response = await fetch(
                `http://localhost:8080/api/appointments/doctor/${encodeURIComponent(doctorId.trim())}?date=${appointmentDate}`,
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )

            if (!response.ok) {

                setDoctorAppointments([])

                setError(
                    'Unable to load booked appointment slots.'
                )

                return
            }

            const responseData =
                await response.json()

            setDoctorAppointments(
                Array.isArray(responseData)
                    ? responseData
                    : []
            )

        } catch (loadError) {

            console.error(
                'Booked slot loading error:',
                loadError
            )

            setDoctorAppointments([])

            setError(
                'Unable to load booked appointment slots.'
            )

        } finally {

            setLoadingSlots(false)
        }
    }


// =====================================================
// CHECK WHETHER TIME SLOT IS BOOKED
// =====================================================

    const isTimeSlotBooked = (time) => {

        return doctorAppointments.some(
            (appointment) => {

                const bookedTime =
                    appointment.appointmentTime
                        ?.substring(0, 5)

                // Cancelled appointment releases its slot.
                const blocksSlot =
                    appointment.status !== 'CANCELLED'

                return (
                    bookedTime === time &&
                    blocksSlot
                )
            }
        )
    }


// =====================================================
// CREATE APPOINTMENT
// =====================================================

    const handleBookAppointment = async (event) => {

        event.preventDefault()

        setError('')
        setSuccessMessage('')


        // -------------------------------------------------
        // REQUIRED FIELD VALIDATION
        // -------------------------------------------------

        if (
            !formData.patientId.trim() ||
            !formData.doctorId.trim() ||
            !formData.appointmentDate ||
            !formData.appointmentTime ||
            !formData.reason.trim()
        ) {

            setError(
                'Please complete all appointment fields.'
            )

            return
        }


        // -------------------------------------------------
        // FRONTEND DOUBLE-BOOKING PROTECTION
        // -------------------------------------------------

        if (
            isTimeSlotBooked(
                formData.appointmentTime
            )
        ) {

            setError(
                'This appointment time is already booked. Please select another time.'
            )

            return
        }


        // -------------------------------------------------
        // AUTHENTICATION VALIDATION
        // -------------------------------------------------

        if (!token) {

            setError(
                'Your login session is unavailable. Please log in again.'
            )

            return
        }


        setLoading(true)

        try {

            // Keep the selected visit reference because it is needed
            // after the appointment has been created successfully.
            const followUpVisit = selectedFollowUpVisit


            // -------------------------------------------------
            // CREATE APPOINTMENT
            // -------------------------------------------------

            const response = await fetch(
                'http://localhost:8080/api/appointments',
                {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                    },

                    body: JSON.stringify({

                        patientId:
                            formData.patientId.trim(),

                        doctorId:
                            formData.doctorId.trim(),

                        appointmentDate:
                        formData.appointmentDate,

                        appointmentTime:
                        formData.appointmentTime,

                        appointmentType:
                        formData.appointmentType,

                        reason:
                            formData.reason.trim(),
                    }),
                }
            )


            if (!response.ok) {

                let errorMessage =
                    'Unable to create appointment.'

                try {

                    const errorData =
                        await response.json()

                    if (errorData?.message) {
                        errorMessage =
                            errorData.message
                    }

                } catch (parseError) {

                    console.error(
                        'Unable to read backend error:',
                        parseError
                    )
                }

                setError(errorMessage)

                return
            }


            const responseData =
                await response.json()


            // -------------------------------------------------
            // SA-16
            // MARK SOURCE VISIT AS FOLLOW-UP SCHEDULED
            // -------------------------------------------------

            if (followUpVisit) {

                const followUpResponse = await fetch(
                    `http://localhost:8080/api/visits/${followUpVisit.id}/follow-up-scheduled`,
                    {
                        method: 'PUT',

                        headers: {
                            'Authorization': `Bearer ${token}`,
                        },
                    }
                )


                if (!followUpResponse.ok) {

                    let followUpErrorMessage =
                        `Appointment ${responseData.id} was created, but the follow-up visit could not be marked as scheduled.`

                    try {

                        const followUpErrorData =
                            await followUpResponse.json()

                        if (followUpErrorData?.message) {
                            followUpErrorMessage =
                                `Appointment ${responseData.id} was created, but: ${followUpErrorData.message}`
                        }

                    } catch (parseError) {

                        console.error(
                            'Unable to read follow-up update error:',
                            parseError
                        )
                    }

                    setError(followUpErrorMessage)

                    // Appointment creation succeeded, so refresh appointment data.
                    await loadDoctorAppointments(
                        formData.doctorId,
                        formData.appointmentDate
                    )

                    await loadTodayAppointments()

                    return
                }


                // Follow-up appointment and visit status are both updated.
                setSelectedFollowUpVisit(null)

                await loadFollowUpVisits()

                setSuccessMessage(
                    `Follow-up appointment created successfully. Appointment ID: ${responseData.id}`
                )

            } else {

                setSuccessMessage(
                    `Appointment created successfully. Appointment ID: ${responseData.id}`
                )
            }

            // -------------------------------------------------
// EP02 INTEGRATION
// LINK THIS APPOINTMENT BACK TO THE FOLLOW-UP RECORD
// -------------------------------------------------

            if (incomingFollowUp) {

                const linkResponse = await fetch(
                    `http://localhost:8080/api/follow-ups/${incomingFollowUp.followUpId}/schedule`,
                    {
                        method: 'PATCH',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`,
                        },
                        body: JSON.stringify({
                            appointmentId: responseData.id,
                        }),
                    }
                )

                if (!linkResponse.ok) {
                    setError(
                        `Appointment ${responseData.id} was created, but the follow-up record could not be updated to SCHEDULED.`
                    )
                } else {
                    setIncomingFollowUp(null)
                    setSuccessMessage(
                        `Follow-up appointment created and linked. Appointment ID: ${responseData.id}`
                    )
                }
            }


            // Refresh booked slots.
            await loadDoctorAppointments(
                formData.doctorId,
                formData.appointmentDate
            )


            // Refresh Today's Appointments.
            // If appointment is for today it appears immediately.
            await loadTodayAppointments()


            // Keep doctor and date selected.
            setFormData({
                patientId: '',
                doctorId: formData.doctorId,
                appointmentDate:
                formData.appointmentDate,
                appointmentTime: '',
                appointmentType: 'STANDARD',
                reason: '',
            })


        } catch (bookingError) {

            console.error(
                'Appointment booking error:',
                bookingError
            )

            setError(
                'Unable to create appointment.'
            )

        } finally {

            setLoading(false)
        }
    }

// =====================================================
// SA-03
// LOAD DOCTOR APPOINTMENTS FOR RESCHEDULING
// =====================================================

    const loadRescheduleDoctorAppointments = async (
        doctorId,
        appointmentDate
    ) => {

        if (!token) {

            setRescheduleError(
                'Your login session is unavailable. Please log in again.'
            )

            return
        }

        setLoadingRescheduleSlots(true)

        try {

            const response = await fetch(
                `http://localhost:8080/api/appointments/doctor/${encodeURIComponent(doctorId.trim())}?date=${appointmentDate}`,
                {
                    method: 'GET',

                    headers: {
                        'Authorization': `Bearer ${token}`,
                    },
                }
            )


            if (!response.ok) {

                setRescheduleDoctorAppointments([])

                setRescheduleError(
                    'Unable to load booked appointment slots.'
                )

                return
            }


            const responseData =
                await response.json()


            setRescheduleDoctorAppointments(
                Array.isArray(responseData)
                    ? responseData
                    : []
            )


        } catch (loadError) {

            console.error(
                'Reschedule slot loading error:',
                loadError
            )

            setRescheduleDoctorAppointments([])

            setRescheduleError(
                'Unable to load booked appointment slots.'
            )

        } finally {

            setLoadingRescheduleSlots(false)
        }
    }


// =====================================================
// SA-03
// SELECT APPOINTMENT FOR RESCHEDULING
// =====================================================

    const handleSelectForReschedule = async (appointment) => {

        setSelectedRescheduleAppointment(appointment)

        setSelectedAppointment(null)
        setSelectedCancelAppointment(null)
        setCancelError('')
        setCancelSuccess('')
        setCheckInError('')
        setCheckInSuccess('')

        setRescheduleForm({
            appointmentDate:
                appointment.appointmentDate ?? '',
            appointmentTime:
                appointment.appointmentTime
                    ?.substring(0, 5) ?? '',
            rescheduleReason: '',
        })

        setRescheduleDoctorAppointments([])
        setRescheduleError('')
        setRescheduleSuccess('')


        if (
            appointment.doctorId &&
            appointment.appointmentDate
        ) {

            await loadRescheduleDoctorAppointments(
                appointment.doctorId,
                appointment.appointmentDate
            )
        }
    }


// =====================================================
// SA-03
// RESCHEDULE DATE CHANGE
// =====================================================

    const handleRescheduleDateChange = async (event) => {

        const selectedDate =
            event.target.value

        setRescheduleForm({
            ...rescheduleForm,
            appointmentDate: selectedDate,
            appointmentTime: '',
        })

        setRescheduleDoctorAppointments([])
        setRescheduleError('')
        setRescheduleSuccess('')


        if (
            !selectedRescheduleAppointment?.doctorId ||
            !selectedDate
        ) {
            return
        }


        await loadRescheduleDoctorAppointments(
            selectedRescheduleAppointment.doctorId,
            selectedDate
        )
    }


// =====================================================
// SA-03
// NORMAL RESCHEDULE FORM CHANGE
// =====================================================

    const handleRescheduleChange = (event) => {

        const { name, value } =
            event.target

        setRescheduleForm({
            ...rescheduleForm,
            [name]: value,
        })

        setRescheduleError('')
        setRescheduleSuccess('')
    }


// =====================================================
// SA-03
// CHECK WHETHER RESCHEDULE SLOT IS BOOKED
// =====================================================

    const isRescheduleTimeSlotBooked = (time) => {

        return rescheduleDoctorAppointments.some(
            (appointment) => {

                const bookedTime =
                    appointment.appointmentTime
                        ?.substring(0, 5)

                const isCurrentAppointment =
                    appointment.id ===
                    selectedRescheduleAppointment?.id

                const blocksSlot =
                    appointment.status !== 'CANCELLED'

                return (
                    bookedTime === time &&
                    !isCurrentAppointment &&
                    blocksSlot
                )
            }
        )
    }


// =====================================================
// SA-03
// CLOSE RESCHEDULE PANEL
// =====================================================

    const handleCancelReschedule = () => {

        setSelectedRescheduleAppointment(null)

        setRescheduleForm({
            appointmentDate: '',
            appointmentTime: '',
            rescheduleReason: '',
        })

        setRescheduleDoctorAppointments([])
        setRescheduleError('')
        setRescheduleSuccess('')
    }


// =====================================================
// SA-03
// CONFIRM RESCHEDULE
// =====================================================

    const handleConfirmReschedule = async () => {

        setRescheduleError('')
        setRescheduleSuccess('')


        if (!selectedRescheduleAppointment) {

            setRescheduleError(
                'Please select an appointment to reschedule.'
            )

            return
        }


        const canReschedule =
            selectedRescheduleAppointment.status === 'SCHEDULED' ||
            selectedRescheduleAppointment.status === 'RESCHEDULED'


        if (!canReschedule) {

            setRescheduleError(
                `Appointment cannot be rescheduled because its status is ${selectedRescheduleAppointment.status}.`
            )

            return
        }


        if (
            !rescheduleForm.appointmentDate ||
            !rescheduleForm.appointmentTime ||
            !rescheduleForm.rescheduleReason.trim()
        ) {

            setRescheduleError(
                'Please complete the new date, new time and reschedule reason.'
            )

            return
        }


        if (
            isRescheduleTimeSlotBooked(
                rescheduleForm.appointmentTime
            )
        ) {

            setRescheduleError(
                'This appointment time is already booked. Please select another time.'
            )

            return
        }


        if (!token) {

            setRescheduleError(
                'Your login session is unavailable. Please log in again.'
            )

            return
        }


        setRescheduling(true)

        try {

            const response = await fetch(
                `http://localhost:8080/api/appointments/${selectedRescheduleAppointment.id}/reschedule`,
                {
                    method: 'PUT',

                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                    },

                    body: JSON.stringify({
                        appointmentDate:
                        rescheduleForm.appointmentDate,

                        appointmentTime:
                        rescheduleForm.appointmentTime,

                        rescheduleReason:
                            rescheduleForm.rescheduleReason.trim(),
                    }),
                }
            )


            if (!response.ok) {

                let errorMessage =
                    'Unable to reschedule appointment.'

                try {

                    const errorData =
                        await response.json()

                    if (errorData?.message) {
                        errorMessage =
                            errorData.message
                    }

                } catch (parseError) {

                    console.error(
                        'Unable to read reschedule error:',
                        parseError
                    )
                }

                setRescheduleError(errorMessage)

                return
            }


            const responseData =
                await response.json()


            setSelectedRescheduleAppointment(
                responseData
            )


            setRescheduleSuccess(
                `Appointment ${responseData.id} rescheduled successfully to ${responseData.appointmentDate} at ${responseData.appointmentTime}.`
            )


            // Refresh today's appointments.
            // If the appointment was moved to another day,
            // it disappears from today's list automatically.
            await loadTodayAppointments()


            // Refresh the normal booking slot list only when
            // the booking form is viewing the affected doctor/date.
            if (
                formData.doctorId.trim() ===
                responseData.doctorId &&
                formData.appointmentDate ===
                responseData.appointmentDate
            ) {

                await loadDoctorAppointments(
                    responseData.doctorId,
                    responseData.appointmentDate
                )
            }


            // Refresh slots used by this reschedule panel.
            await loadRescheduleDoctorAppointments(
                responseData.doctorId,
                responseData.appointmentDate
            )


            setRescheduleForm({
                appointmentDate:
                responseData.appointmentDate,

                appointmentTime:
                    responseData.appointmentTime
                        ?.substring(0, 5) ?? '',

                rescheduleReason: '',
            })


        } catch (rescheduleRequestError) {

            console.error(
                'Appointment reschedule error:',
                rescheduleRequestError
            )

            setRescheduleError(
                'Unable to reschedule appointment.'
            )

        } finally {

            setRescheduling(false)
        }
    }


// =====================================================
// SA-04
// SELECT APPOINTMENT FOR CANCELLATION
// =====================================================

    const handleSelectForCancellation = (appointment) => {

        setSelectedCancelAppointment(appointment)

        // Only one appointment action panel is shown at a time.
        setSelectedAppointment(null)
        setSelectedRescheduleAppointment(null)

        setCancellationReason('')
        setCancelError('')
        setCancelSuccess('')

        setCheckInError('')
        setCheckInSuccess('')
        setRescheduleError('')
        setRescheduleSuccess('')
    }


// =====================================================
// SA-04
// CLOSE CANCELLATION PANEL
// =====================================================

    const handleCloseCancellation = () => {

        setSelectedCancelAppointment(null)
        setCancellationReason('')
        setCancelError('')
        setCancelSuccess('')
    }


// =====================================================
// SA-04
// CONFIRM APPOINTMENT CANCELLATION
// =====================================================

    const handleConfirmCancellation = async () => {

        setCancelError('')
        setCancelSuccess('')

        if (!selectedCancelAppointment) {

            setCancelError(
                'Please select an appointment to cancel.'
            )

            return
        }

        const canCancel =
            selectedCancelAppointment.status === 'SCHEDULED' ||
            selectedCancelAppointment.status === 'RESCHEDULED'

        if (!canCancel) {

            setCancelError(
                `Appointment cannot be cancelled because its status is ${selectedCancelAppointment.status}.`
            )

            return
        }

        if (!cancellationReason.trim()) {

            setCancelError(
                'Please enter a cancellation reason.'
            )

            return
        }

        if (!token) {

            setCancelError(
                'Your login session is unavailable. Please log in again.'
            )

            return
        }

        setCancelling(true)

        try {

            const response = await fetch(
                `http://localhost:8080/api/appointments/${selectedCancelAppointment.id}/cancel`,
                {
                    method: 'PUT',

                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                    },

                    body: JSON.stringify({
                        cancellationReason:
                            cancellationReason.trim(),
                    }),
                }
            )

            if (!response.ok) {

                let errorMessage =
                    'Unable to cancel appointment.'

                try {

                    const errorData =
                        await response.json()

                    if (errorData?.message) {
                        errorMessage =
                            errorData.message
                    }

                } catch (parseError) {

                    console.error(
                        'Unable to read cancellation error:',
                        parseError
                    )
                }

                setCancelError(errorMessage)

                return
            }

            const responseData =
                await response.json()

            setSelectedCancelAppointment(
                responseData
            )

            setCancelSuccess(
                `Appointment ${responseData.id} cancelled successfully.`
            )

            // Refresh today's appointment table so the new
            // CANCELLED status is displayed immediately.
            await loadTodayAppointments()

            // Refresh the booking slot list when the normal
            // booking form is currently viewing this doctor/date.
            // CANCELLED appointments no longer freeze their slots.
            if (
                formData.doctorId.trim() ===
                responseData.doctorId &&
                formData.appointmentDate ===
                responseData.appointmentDate
            ) {

                await loadDoctorAppointments(
                    responseData.doctorId,
                    responseData.appointmentDate
                )
            }

            // If the cancellation happened after opening a
            // reschedule view for the same doctor/date, refresh
            // those slots as well.
            if (
                rescheduleForm.appointmentDate ===
                responseData.appointmentDate
            ) {

                await loadRescheduleDoctorAppointments(
                    responseData.doctorId,
                    responseData.appointmentDate
                )
            }

            setCancellationReason('')

        } catch (cancellationRequestError) {

            console.error(
                'Appointment cancellation error:',
                cancellationRequestError
            )

            setCancelError(
                'Unable to cancel appointment.'
            )

        } finally {

            setCancelling(false)
        }
    }


// =====================================================
// SELECT APPOINTMENT FOR CHECK-IN
// =====================================================

    const handleSelectForCheckIn = (appointment) => {

        setSelectedAppointment(appointment)

        setSelectedRescheduleAppointment(null)
        setSelectedCancelAppointment(null)
        setCancelError('')
        setCancelSuccess('')
        setRescheduleError('')
        setRescheduleSuccess('')

        setQueuePriority('NORMAL')

        setCheckInError('')
        setCheckInSuccess('')
    }


// =====================================================
// CANCEL CHECK-IN SELECTION
// =====================================================

    const handleCancelCheckIn = () => {

        setSelectedAppointment(null)

        setQueuePriority('NORMAL')

        setCheckInError('')
        setCheckInSuccess('')
    }


// =====================================================
// CONFIRM PATIENT CHECK-IN
// =====================================================

    const handleConfirmCheckIn = async () => {

        setCheckInError('')
        setCheckInSuccess('')


        if (!selectedAppointment) {

            setCheckInError(
                'Please select an appointment.'
            )

            return
        }


        const canCheckIn =
            selectedAppointment.status === 'SCHEDULED' ||
            selectedAppointment.status === 'RESCHEDULED'


        if (!canCheckIn) {

            setCheckInError(
                `Appointment cannot be checked in because its status is ${selectedAppointment.status}.`
            )

            return
        }


        if (!token) {

            setCheckInError(
                'Your login session is unavailable. Please log in again.'
            )

            return
        }


        setCheckingIn(true)

        try {

            const response = await fetch(
                'http://localhost:8080/api/queue/check-in',
                {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`,
                    },

                    // Patient, doctor and appointment are
                    // automatically obtained from the
                    // selected appointment.
                    body: JSON.stringify({

                        patientId:
                        selectedAppointment.patientId,

                        doctorId:
                        selectedAppointment.doctorId,

                        appointmentId:
                        selectedAppointment.id,

                        priority:
                        queuePriority,
                    }),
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

                } catch (parseError) {

                    console.error(
                        'Unable to read check-in error:',
                        parseError
                    )
                }

                setCheckInError(errorMessage)

                return
            }


            const responseData =
                await response.json()


            setCheckInSuccess(
                `Patient checked in successfully. Queue token: ${responseData['queueToken'] ?? responseData['id'] ?? ''}`
            )


            // Reload today's appointments.
            await loadTodayAppointments()


        } catch (checkInRequestError) {

            console.error(
                'Patient check-in error:',
                checkInRequestError
            )

            setCheckInError(
                'Unable to check in patient.'
            )

        } finally {

            setCheckingIn(false)
        }
    }


// =====================================================
// UI
// =====================================================

    return (
        <Layout pageTitle="Appointments" role="receptionist">
            <div>

                {/* =====================================================
                PAGE HEADER
                ===================================================== */}

                <h2 className="page-title">
                    Appointment Management
                </h2>

                <p className="page-description">
                    Manage appointments and patient check-in using the doctor's available schedule.
                </p>


                {/* =====================================================
                BOOK NEW APPOINTMENT
                ===================================================== */}

                <div className="page-card">

                    <h3 style={{ marginBottom: '20px' }}>
                        Book New Appointment
                    </h3>


                    <form onSubmit={handleBookAppointment}>

                        {selectedFollowUpVisit && (

                            <div
                                style={{
                                    marginBottom: '20px',
                                    padding: '14px',
                                    border: '1px solid #d9e3f0',
                                    borderRadius: '8px',
                                }}
                            >
                                <strong>Scheduling Follow-Up:</strong>{' '}
                                Patient {selectedFollowUpVisit.patientId} with Doctor {getDoctorLabel(selectedFollowUpVisit.doctorId)}
                                {' '}from visit {selectedFollowUpVisit.visitDate}.

                                <button
                                    type="button"
                                    className="careflow-btn"
                                    onClick={handleCancelFollowUpSelection}
                                    style={{ marginLeft: '12px' }}
                                    disabled={loading}
                                >
                                    Cancel Follow-Up Selection
                                </button>
                            </div>
                        )}

                        {incomingFollowUp && (
                            <div
                                style={{
                                    marginBottom: '20px',
                                    padding: '14px',
                                    border: '1px solid #d9e3f0',
                                    borderRadius: '8px',
                                }}
                            >
                                <strong>Scheduling from Follow-Up requirement</strong>{' '}
                                (recommended date: {incomingFollowUp.recommendedDate || 'not set'}).
                                Patient and doctor are locked; pick the actual date and time below.
                            </div>
                        )}

                        <div className="form-grid">


                            {/* PATIENT ID */}

                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="patientId"
                                >
                                    Patient ID
                                </label>

                                <select
                                    id="patientId"
                                    name="patientId"
                                    className="form-input"
                                    value={formData.patientId}
                                    onChange={handleChange}
                                    disabled={Boolean(selectedFollowUpVisit) || Boolean(incomingFollowUp)}
                                >
                                    <option value="" disabled>Select a patient...</option>
                                    {patientOptions.map((p) => (
                                        <option key={p.patientId} value={p.patientId}>
                                            {p.patientId} - {p.firstName} {p.lastName}
                                        </option>
                                    ))}
                                </select>

                            </div>


                            {/* DOCTOR ID */}

                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="doctorId"
                                >
                                    Doctor
                                </label>

                                <select
                                    id="doctorId"
                                    name="doctorId"
                                    className="form-input"
                                    value={formData.doctorId}
                                    onChange={handleDoctorChange}
                                    disabled={Boolean(selectedFollowUpVisit) || Boolean(incomingFollowUp)}
                                >
                                    <option value="" disabled>Select a doctor...</option>
                                    {doctorOptions.map((d) => (
                                        <option key={d.id} value={d.id}>
                                            {d.fullName}
                                        </option>
                                    ))}
                                </select>

                            </div>


                            {/* APPOINTMENT DATE */}

                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="appointmentDate"
                                >
                                    Appointment Date
                                </label>

                                <input
                                    id="appointmentDate"
                                    name="appointmentDate"
                                    className="form-input"
                                    type="date"
                                    value={formData.appointmentDate}
                                    onChange={handleDateChange}
                                />

                            </div>


                            {/* APPOINTMENT TIME */}

                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="appointmentTime"
                                >
                                    Appointment Time
                                </label>

                                <select
                                    id="appointmentTime"
                                    name="appointmentTime"
                                    className="form-input"
                                    value={formData.appointmentTime}
                                    onChange={handleChange}
                                    disabled={
                                        !formData.doctorId.trim() ||
                                        !formData.appointmentDate ||
                                        loadingSlots
                                    }
                                >

                                    <option value="">

                                        {loadingSlots
                                            ? 'Loading time slots...'
                                            : !formData.doctorId.trim() ||
                                            !formData.appointmentDate
                                                ? 'Select doctor and date first'
                                                : 'Select appointment time'
                                        }

                                    </option>


                                    {timeSlots.map((slot) => {

                                        const booked =
                                            isTimeSlotBooked(
                                                slot.value
                                            )

                                        return (

                                            <option
                                                key={slot.value}
                                                value={slot.value}
                                                disabled={booked}
                                            >

                                                {booked
                                                    ? `${slot.label} - Booked`
                                                    : slot.label
                                                }

                                            </option>
                                        )
                                    })}

                                </select>

                            </div>


                            {/* APPOINTMENT TYPE */}

                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="appointmentType"
                                >
                                    Appointment Type
                                </label>

                                <select
                                    id="appointmentType"
                                    name="appointmentType"
                                    className="form-input"
                                    value={formData.appointmentType}
                                    onChange={handleChange}
                                    disabled={Boolean(selectedFollowUpVisit) || Boolean(incomingFollowUp)}
                                >

                                    <option value="STANDARD">
                                        Standard
                                    </option>

                                    <option value="FOLLOW_UP">
                                        Follow-Up
                                    </option>

                                    <option value="URGENT">
                                        Urgent
                                    </option>

                                </select>

                            </div>


                            {/* REASON */}

                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="reason"
                                >
                                    Reason
                                </label>

                                <input
                                    id="reason"
                                    name="reason"
                                    className="form-input"
                                    type="text"
                                    placeholder="Enter appointment reason"
                                    value={formData.reason}
                                    onChange={handleChange}
                                />

                            </div>

                        </div>


                        {/* BOOKING ERROR */}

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


                        {/* BOOKING SUCCESS */}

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


                        <div style={{ marginTop: '20px' }}>

                            <button
                                type="submit"
                                className="careflow-btn careflow-btn-primary"
                                disabled={
                                    loading ||
                                    loadingSlots
                                }
                            >

                                {loading
                                    ? 'Booking...'
                                    : 'Book Appointment'
                                }

                            </button>

                        </div>

                    </form>

                </div>


                {/* =====================================================
                SA-16 FOLLOW-UP APPOINTMENT SCHEDULING
                ===================================================== */}

                <div
                    className="page-card"
                    style={{ marginTop: '24px' }}
                >

                    <h3 style={{ marginBottom: '8px' }}>
                        Follow-Up Required Visits
                    </h3>

                    <p
                        style={{
                            marginBottom: '20px',
                            color: '#666',
                        }}
                    >
                        Select a visit marked by the doctor as requiring follow-up, then schedule the follow-up using the existing appointment form.
                    </p>

                    {followUpError && (
                        <p
                            style={{
                                color: '#c93c3c',
                                marginBottom: '16px',
                            }}
                        >
                            {followUpError}
                        </p>
                    )}

                    {loadingFollowUpVisits ? (
                        <p>Loading follow-up-required visits...</p>
                    ) : followUpVisits.length === 0 ? (
                        <p>No visits currently marked as requiring follow-up.</p>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table
                                style={{
                                    width: '100%',
                                    borderCollapse: 'collapse',
                                }}
                            >
                                <thead>
                                <tr>
                                    <th style={tableHeaderStyle}>Visit ID</th>
                                    <th style={tableHeaderStyle}>Patient</th>
                                    <th style={tableHeaderStyle}>Doctor</th>
                                    <th style={tableHeaderStyle}>Visit Date</th>
                                    <th style={tableHeaderStyle}>Follow-Up</th>
                                    <th style={tableHeaderStyle}>Action</th>
                                </tr>
                                </thead>

                                <tbody>
                                {followUpVisits.map((visit) => (
                                    <tr key={visit.id}>
                                        <td style={tableCellStyle}>
                                            {visit.id}
                                        </td>
                                        <td style={tableCellStyle}>
                                            {visit.patientId}
                                        </td>
                                        <td style={tableCellStyle}>
                                            {getDoctorLabel(visit.doctorId)}
                                        </td>
                                        <td style={tableCellStyle}>
                                            {visit.visitDate}
                                        </td>
                                        <td style={tableCellStyle}>
                                            {visit.followUpRequired ? 'Required' : 'Not Required'}
                                        </td>
                                        <td style={tableCellStyle}>
                                            <button
                                                type="button"
                                                className="careflow-btn careflow-btn-primary"
                                                onClick={() =>
                                                    handleSelectFollowUpVisit(visit)
                                                }
                                            >
                                                Schedule Follow-Up
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                </div>


                {/* =====================================================
                SA-05 APPOINTMENT CALENDAR
                ===================================================== */}

                <div
                    className="page-card"
                    style={{ marginTop: '24px' }}
                >

                    <h3 style={{ marginBottom: '8px' }}>
                        Appointment Calendar
                    </h3>

                    <p
                        style={{
                            marginBottom: '20px',
                            color: '#666',
                        }}
                    >
                        Select a date to view all appointments scheduled for that day.
                    </p>

                    <div
                        className="form-group"
                        style={{
                            maxWidth: '320px',
                            marginBottom: '20px',
                        }}
                    >

                        <label
                            className="form-label"
                            htmlFor="calendarDate"
                        >
                            Calendar Date
                        </label>

                        <input
                            id="calendarDate"
                            className="form-input"
                            type="date"
                            value={calendarDate}
                            onChange={handleCalendarDateChange}
                        />

                    </div>

                    {calendarError && (

                        <p
                            style={{
                                color: '#c93c3c',
                                marginBottom: '16px',
                            }}
                        >
                            {calendarError}
                        </p>
                    )}

                    {!calendarDate ? (

                        <p>
                            Select a date to view appointments.
                        </p>

                    ) : loadingCalendar ? (

                        <p>
                            Loading appointments...
                        </p>

                    ) : calendarAppointments.length === 0 ? (

                        <p>
                            No appointments scheduled for {calendarDate}.
                        </p>

                    ) : (

                        <div
                            style={{
                                overflowX: 'auto',
                            }}
                        >

                            <table
                                style={{
                                    width: '100%',
                                    borderCollapse: 'collapse',
                                }}
                            >

                                <thead>

                                <tr>

                                    <th style={tableHeaderStyle}>
                                        ID
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Patient
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Doctor
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Time
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Type
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Status
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Reason
                                    </th>

                                </tr>

                                </thead>

                                <tbody>

                                {calendarAppointments.map(
                                    (appointment) => (

                                        <tr key={appointment.id}>

                                            <td style={tableCellStyle}>
                                                {appointment.id}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {appointment.patientId}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {getDoctorLabel(appointment.doctorId)}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {appointment.appointmentTime}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {appointment.appointmentType}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {appointment.status}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {appointment.reason}
                                            </td>

                                        </tr>
                                    )
                                )}

                                </tbody>

                            </table>

                        </div>
                    )}

                </div>


                {/* =====================================================
                TODAY'S APPOINTMENTS
                ===================================================== */}

                <div
                    className="page-card"
                    style={{ marginTop: '24px' }}
                >

                    <h3 style={{ marginBottom: '8px' }}>
                        Today's Appointments
                    </h3>

                    <p
                        style={{
                            marginBottom: '20px',
                            color: '#666',
                        }}
                    >
                        Check in, reschedule, or cancel active appointments.
                    </p>


                    {loadingTodayAppointments ? (

                        <p>
                            Loading today's appointments...
                        </p>

                    ) : todayAppointments.length === 0 ? (

                        <p>
                            No appointments scheduled for today.
                        </p>

                    ) : (

                        <div
                            style={{
                                overflowX: 'auto',
                            }}
                        >

                            <table
                                style={{
                                    width: '100%',
                                    borderCollapse: 'collapse',
                                }}
                            >

                                <thead>

                                <tr>

                                    <th style={tableHeaderStyle}>
                                        ID
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Patient
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Doctor
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Time
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Type
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Status
                                    </th>

                                    <th style={tableHeaderStyle}>
                                        Action
                                    </th>

                                </tr>

                                </thead>


                                <tbody>

                                {todayAppointments.map(
                                    (appointment) => (

                                        <tr key={appointment.id}>

                                            <td style={tableCellStyle}>
                                                {appointment.id}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {appointment.patientId}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {getDoctorLabel(appointment.doctorId)}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {appointment.appointmentTime}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {appointment.appointmentType}
                                            </td>

                                            <td style={tableCellStyle}>
                                                {appointment.status}
                                            </td>

                                            <td style={tableCellStyle}>

                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        gap: '8px',
                                                        flexWrap: 'wrap',
                                                    }}
                                                >

                                                    <button
                                                        type="button"
                                                        className="careflow-btn careflow-btn-primary"
                                                        disabled={
                                                            appointment.status !== 'SCHEDULED' &&
                                                            appointment.status !== 'RESCHEDULED'
                                                        }
                                                        onClick={() =>
                                                            handleSelectForCheckIn(
                                                                appointment
                                                            )
                                                        }
                                                    >
                                                        Check In
                                                    </button>


                                                    <button
                                                        type="button"
                                                        className="careflow-btn"
                                                        disabled={
                                                            appointment.status !== 'SCHEDULED' &&
                                                            appointment.status !== 'RESCHEDULED'
                                                        }
                                                        onClick={() =>
                                                            handleSelectForReschedule(
                                                                appointment
                                                            )
                                                        }
                                                    >
                                                        Reschedule
                                                    </button>


                                                    <button
                                                        type="button"
                                                        className="careflow-btn"
                                                        disabled={
                                                            appointment.status !== 'SCHEDULED' &&
                                                            appointment.status !== 'RESCHEDULED'
                                                        }
                                                        onClick={() =>
                                                            handleSelectForCancellation(
                                                                appointment
                                                            )
                                                        }
                                                    >
                                                        Cancel
                                                    </button>

                                                </div>

                                            </td>

                                        </tr>
                                    )
                                )}

                                </tbody>

                            </table>

                        </div>
                    )}

                </div>


                {/* =====================================================
                SA-03 RESCHEDULE APPOINTMENT PANEL
                ===================================================== */}

                {selectedRescheduleAppointment && (

                    <div
                        className="page-card"
                        style={{ marginTop: '24px' }}
                    >

                        <h3 style={{ marginBottom: '8px' }}>
                            Reschedule Appointment
                        </h3>

                        <p
                            style={{
                                marginBottom: '20px',
                                color: '#666',
                            }}
                        >
                            Select a new appointment date and available time slot.
                        </p>


                        <div className="form-grid">


                            <div className="form-group">

                                <label className="form-label">
                                    Appointment ID
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        selectedRescheduleAppointment.id
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label className="form-label">
                                    Patient ID
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        selectedRescheduleAppointment.patientId
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label className="form-label">
                                    Doctor
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        getDoctorLabel(selectedRescheduleAppointment.doctorId)
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label className="form-label">
                                    Current Status
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        selectedRescheduleAppointment.status
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="rescheduleDate"
                                >
                                    New Appointment Date
                                </label>

                                <input
                                    id="rescheduleDate"
                                    className="form-input"
                                    type="date"
                                    value={
                                        rescheduleForm.appointmentDate
                                    }
                                    onChange={
                                        handleRescheduleDateChange
                                    }
                                />

                            </div>


                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="rescheduleTime"
                                >
                                    New Appointment Time
                                </label>

                                <select
                                    id="rescheduleTime"
                                    name="appointmentTime"
                                    className="form-input"
                                    value={
                                        rescheduleForm.appointmentTime
                                    }
                                    onChange={
                                        handleRescheduleChange
                                    }
                                    disabled={
                                        !rescheduleForm.appointmentDate ||
                                        loadingRescheduleSlots
                                    }
                                >

                                    <option value="">

                                        {loadingRescheduleSlots
                                            ? 'Loading time slots...'
                                            : !rescheduleForm.appointmentDate
                                                ? 'Select new date first'
                                                : 'Select new appointment time'
                                        }

                                    </option>


                                    {timeSlots.map((slot) => {

                                        const booked =
                                            isRescheduleTimeSlotBooked(
                                                slot.value
                                            )

                                        return (

                                            <option
                                                key={slot.value}
                                                value={slot.value}
                                                disabled={booked}
                                            >

                                                {booked
                                                    ? `${slot.label} - Booked`
                                                    : slot.label
                                                }

                                            </option>
                                        )
                                    })}

                                </select>

                            </div>


                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="rescheduleReason"
                                >
                                    Reschedule Reason
                                </label>

                                <input
                                    id="rescheduleReason"
                                    name="rescheduleReason"
                                    className="form-input"
                                    type="text"
                                    placeholder="Enter reason for rescheduling"
                                    value={
                                        rescheduleForm.rescheduleReason
                                    }
                                    onChange={
                                        handleRescheduleChange
                                    }
                                />

                            </div>

                        </div>


                        {rescheduleError && (

                            <p
                                style={{
                                    color: '#c93c3c',
                                    marginTop: '16px',
                                }}
                            >
                                {rescheduleError}
                            </p>
                        )}


                        {rescheduleSuccess && (

                            <p
                                style={{
                                    color: '#2e914b',
                                    marginTop: '16px',
                                }}
                            >
                                {rescheduleSuccess}
                            </p>
                        )}


                        <div
                            style={{
                                marginTop: '20px',
                                display: 'flex',
                                gap: '12px',
                            }}
                        >

                            <button
                                type="button"
                                className="careflow-btn careflow-btn-primary"
                                onClick={
                                    handleConfirmReschedule
                                }
                                disabled={
                                    rescheduling ||
                                    loadingRescheduleSlots
                                }
                            >

                                {rescheduling
                                    ? 'Rescheduling...'
                                    : 'Confirm Reschedule'
                                }

                            </button>


                            <button
                                type="button"
                                className="careflow-btn"
                                onClick={
                                    handleCancelReschedule
                                }
                                disabled={rescheduling}
                            >
                                Close
                            </button>

                        </div>

                    </div>
                )}


                {/* =====================================================
                SA-04 CANCEL APPOINTMENT PANEL
                ===================================================== */}

                {selectedCancelAppointment && (

                    <div
                        className="page-card"
                        style={{ marginTop: '24px' }}
                    >

                        <h3 style={{ marginBottom: '8px' }}>
                            Cancel Appointment
                        </h3>

                        <p
                            style={{
                                marginBottom: '20px',
                                color: '#666',
                            }}
                        >
                            Confirm the selected appointment and provide a reason for cancellation.
                        </p>


                        <div className="form-grid">


                            <div className="form-group">

                                <label className="form-label">
                                    Appointment ID
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        selectedCancelAppointment.id
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label className="form-label">
                                    Patient ID
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        selectedCancelAppointment.patientId
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label className="form-label">
                                    Doctor
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        getDoctorLabel(selectedCancelAppointment.doctorId)
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label className="form-label">
                                    Appointment Date
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        selectedCancelAppointment.appointmentDate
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
                                    value={
                                        selectedCancelAppointment.appointmentTime
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label className="form-label">
                                    Current Status
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        selectedCancelAppointment.status
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="cancellationReason"
                                >
                                    Cancellation Reason
                                </label>

                                <input
                                    id="cancellationReason"
                                    className="form-input"
                                    type="text"
                                    placeholder="Enter reason for cancellation"
                                    value={cancellationReason}
                                    onChange={(event) => {
                                        setCancellationReason(
                                            event.target.value
                                        )
                                        setCancelError('')
                                        setCancelSuccess('')
                                    }}
                                    disabled={
                                        selectedCancelAppointment.status ===
                                        'CANCELLED'
                                    }
                                />

                            </div>

                        </div>


                        {cancelError && (

                            <p
                                style={{
                                    color: '#c93c3c',
                                    marginTop: '16px',
                                }}
                            >
                                {cancelError}
                            </p>
                        )}


                        {cancelSuccess && (

                            <p
                                style={{
                                    color: '#2e914b',
                                    marginTop: '16px',
                                }}
                            >
                                {cancelSuccess}
                            </p>
                        )}


                        <div
                            style={{
                                marginTop: '20px',
                                display: 'flex',
                                gap: '12px',
                            }}
                        >

                            <button
                                type="button"
                                className="careflow-btn careflow-btn-primary"
                                onClick={
                                    handleConfirmCancellation
                                }
                                disabled={
                                    cancelling ||
                                    selectedCancelAppointment.status ===
                                    'CANCELLED'
                                }
                            >

                                {cancelling
                                    ? 'Cancelling...'
                                    : selectedCancelAppointment.status ===
                                    'CANCELLED'
                                        ? 'Cancelled'
                                        : 'Confirm Cancellation'
                                }

                            </button>


                            <button
                                type="button"
                                className="careflow-btn"
                                onClick={
                                    handleCloseCancellation
                                }
                                disabled={cancelling}
                            >
                                Close
                            </button>

                        </div>

                    </div>
                )}


                {/* =====================================================
                CHECK-IN PANEL
                ===================================================== */}

                {selectedAppointment && (

                    <div
                        className="page-card"
                        style={{ marginTop: '24px' }}
                    >

                        <h3 style={{ marginBottom: '20px' }}>
                            Confirm Patient Check-In
                        </h3>


                        <div className="form-grid">


                            <div className="form-group">

                                <label className="form-label">
                                    Appointment ID
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        selectedAppointment.id
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label className="form-label">
                                    Patient ID
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        selectedAppointment.patientId
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label className="form-label">
                                    Doctor
                                </label>

                                <input
                                    className="form-input"
                                    value={
                                        getDoctorLabel(selectedAppointment.doctorId)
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
                                    value={
                                        selectedAppointment.appointmentTime
                                    }
                                    readOnly
                                />

                            </div>


                            <div className="form-group">

                                <label
                                    className="form-label"
                                    htmlFor="queuePriority"
                                >
                                    Queue Priority
                                </label>

                                <select
                                    id="queuePriority"
                                    className="form-input"
                                    value={queuePriority}
                                    onChange={(event) =>
                                        setQueuePriority(
                                            event.target.value
                                        )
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


                        {checkInError && (

                            <p
                                style={{
                                    color: '#c93c3c',
                                    marginTop: '16px',
                                }}
                            >
                                {checkInError}
                            </p>
                        )}


                        {checkInSuccess && (

                            <p
                                style={{
                                    color: '#2e914b',
                                    marginTop: '16px',
                                }}
                            >
                                {checkInSuccess}
                            </p>
                        )}


                        <div
                            style={{
                                marginTop: '20px',
                                display: 'flex',
                                gap: '12px',
                            }}
                        >

                            <button
                                type="button"
                                className="careflow-btn careflow-btn-primary"
                                onClick={handleConfirmCheckIn}
                                disabled={checkingIn}
                            >

                                {checkingIn
                                    ? 'Checking In...'
                                    : 'Confirm Check-In'
                                }

                            </button>


                            <button
                                type="button"
                                className="careflow-btn"
                                onClick={handleCancelCheckIn}
                                disabled={checkingIn}
                            >
                                Close
                            </button>

                        </div>

                    </div>
                )}

            </div>
        </Layout>
    )
}


// =====================================================
// SIMPLE TABLE STYLES
// =====================================================

const tableHeaderStyle = {
    textAlign: 'left',
    padding: '12px',
    borderBottom: '1px solid #ddd',
}

const tableCellStyle = {
    padding: '12px',
    borderBottom: '1px solid #eee',
}


export default AppointmentManagement