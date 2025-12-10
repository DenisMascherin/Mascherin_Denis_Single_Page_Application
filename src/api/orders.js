import axios from 'axios';

const API_URL = 'http://localhost:3000/orders';
const DISHES_URL = 'http://localhost:3000/dishes';

export const getOrders = async () => {
  try {
    const response = await axios.get(API_URL);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const createOrder = async (newOrder) => {
  try {
    const orderToSend = {
      tableId: String(newOrder.table), 
      dishes: newOrder.dishes, 
      completed: false,
      timestamp: new Date().getTime()
    };
    const response = await axios.post(API_URL, orderToSend);
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateOrderDishes = async (orderId, updatedDishes) => {
  try {
    const response = await axios.patch(`${API_URL}/${orderId}`, { dishes: updatedDishes });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const deleteOrder = async (orderId) => {
  try {
    await axios.delete(`${API_URL}/${orderId}`);
  } catch (error) {
    throw error;
  }
};

export const getAvailableDishes = async () => {
  try {
    const response = await axios.get(DISHES_URL); 
    return response.data.map(dish => ({
        id: dish.id,
        name: dish.nome
    }));
  } catch (error) {
    throw error;
  }
};

export const getTables = () => {
    return [1, 2, 3, 4, 5].map(id => ({ id: String(id), name: `Tavolo ${id}` }));
};