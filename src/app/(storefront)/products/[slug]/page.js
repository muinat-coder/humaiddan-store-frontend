import { notFound } from "next/navigation";
import { catalogService } from "@/services";
import { ProductDetailView } from "@/features/products/ProductDetailView";

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = catalogService.getProductBySlug(slug);
  if (!product) notFound();

  const related = catalogService
    .getProducts()
    .filter((p) => p.id !== product.id && p.categorySlug === product.categorySlug)
    .slice(0, 4);
  const productReviews = catalogService.getReviewsForProduct(product.id);

  return (
    <ProductDetailView
      product={product}
      related={related}
      productReviews={productReviews}
    />
  );
}
