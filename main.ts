import "dotenv/config";
import { createStorefrontApiClient } from "@shopify/storefront-api-client";

const client = createStorefrontApiClient({
  storeDomain: "https://supah-silly-land.myshopify.com/",
  apiVersion: "2026-04",
  publicAccessToken: process.env.SHOPIFY_STOREFRONT_PUBLIC_TOKEN!,
});

const productQuery = `
  query ProductQuery($handle: String) {
    product(handle: $handle) {
      id
      title
      handle
      variants(first: 10) {
        edges {
          node {
            id
            title
            selectedOptions {
              name
              value
            }
          }
        }
      }
    }
  }
`;

const productResult = await client.request(productQuery, {
  variables: {
    handle: "fetch-ai-shirt",
  },
});

const variants = productResult.data.product.variants.edges;
const blackVariant = variants.find((v: any) =>
  v.node.selectedOptions.some(
    (opt: any) => opt.name === "Color" && opt.value.toLowerCase() === "black"
  )
);

if (!blackVariant) {
  console.error("Black variant not found");
  process.exit(1);
}

const blackVariantId = blackVariant.node.id;
// console.log("Found black variant:", blackVariantId);

const cartCreateMutation = `
  mutation ($input: CartInput!, $country: CountryCode, $language: LanguageCode)
  @inContext(country: $country, language: $language) {
    cartCreate(input: $input) {
      userErrors {
        message
        code
        field
      }
      cart {
        id
        checkoutUrl
      }
    }
  }
`;

const { data, errors, extensions } = await client.request(cartCreateMutation, {
  variables: {
    input: {
      lines: [
        {
          merchandiseId: blackVariantId,
          quantity: 1,
        },
      ],
    },
    country: "US",
    language: "EN",
  },
});

if (errors) {
  console.error("Errors:", errors);
}
if (data?.cartCreate?.userErrors?.length > 0) {
  console.error("User Errors:", data.cartCreate.userErrors);
}

console.log(data.cartCreate.cart.checkoutUrl);
