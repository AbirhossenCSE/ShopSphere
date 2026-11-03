export interface CategoryDto {
  _id: string;
  name: string;
  description?: string;
  createdAt?: string;
}

export interface CreateCategoryInput {
  name: string;
  description?: string;
}

