import axios from './custom_axios';


export const getCoordinates =(address) => {
  return axios.get('api/latlon', {
    params: {
      q: address,
    }
  });
};

export const getDistance =(user_address) => {
  return axios.get('api/distance', {
    params: {
      user_address: user_address,
    }
  });
};