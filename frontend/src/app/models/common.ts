// Fields that Mongoose adds to every document.
export interface MongoDocument {
  _id: string;
  createdAt?: string;
  updatedAt?: string;
}

// Generic message returned by actions such as delete or change password.
export interface ApiMessage {
  message: string;
}
