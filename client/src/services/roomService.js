import api from './api';

export async function fetchRooms() {
  const response = await api.get('/rooms');
  return response.data;
}
