// Self-service "my profile" calls — talks straight to axiosInstance, since
// this is a new concept, not part of the Epic4 adminApi.js surface.
import axiosInstance from './axiosInstance';

export const getMyProfile = () => axiosInstance.get('/profile/me');

export const updateMyProfile = (data) => axiosInstance.put('/profile/me', data);

export const changeMyPassword = (data) => axiosInstance.patch('/profile/me/password', data);