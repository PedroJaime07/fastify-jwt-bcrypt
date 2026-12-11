import type { Product } from "../../generated/prisma/client.js";

function toProductResponse(product: Product) {
    return {
        ...product,
        price: product.price.toFixed(2)
    }
}

function toProductsResponse(products: Product[]) {
    return products.map(toProductResponse)
}

export const mapper = {toProductResponse, toProductsResponse}