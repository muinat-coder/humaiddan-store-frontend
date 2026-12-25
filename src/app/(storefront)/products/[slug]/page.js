import { notFound } from "next/navigation";
import { catalogApi } from "@/services/catalog-api";
import { ProductDetailView } from "@/features/products/ProductDetailView";

export async function generateStaticParams() {
  const products = await catalogApi.getProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const detail = await catalogApi.getProductDetail(slug);
  if (!detail?.product) return { title: "Product Not Found | Humaiddan Stores" };
  const { product } = detail;

  return {
    title: `${product.name} | Humaiddan Stores`,
    description:
      product.description?.slice(0, 155) ||
      `Wholesale ${product.name} bundle from Humaiddan Stores Lagos.`,
    openGraph: {
      title: `${product.name} | Humaiddan Stores`,
      description: product.description?.slice(0, 155),
      images: product.images?.[0] ? [product.images[0]] : undefined,
    },
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const detail = await catalogApi.getProductDetail(slug);
  if (!detail?.product) notFound();

  return (
    <ProductDetailView
      product={detail.product}
      related={detail.related}
      productReviews={detail.reviews}
    />
  );
}
