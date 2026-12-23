export type Restaurant = {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  deliveryTime: string;
  image: string;
  priceForTwo: number;
  offer: string;
  address: string;
  dineout: boolean;
};

export type MenuItem = {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  price: number;
  category: string;
  vegetarian: boolean;
  image: string;
};

export type CartItem = MenuItem & { quantity: number };

export type CheckoutDetails = {
  customerName: string;
  email: string;
  address: string;
};

export type ContactDetails = {
  name: string;
  email: string;
};

export type ReservationDetails = {
  restaurantId: string;
  name: string;
  phone: string;
  guests: number;
  date: string;
  time: string;
};
