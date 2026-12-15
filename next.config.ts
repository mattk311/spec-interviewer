import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/chat": ["./prompts/**/*"],
    "/api/generate": ["./prompts/**/*"],
    "/api/example": ["./prompts/**/*", "./specs/appointment-booking/**/*"],
  },
};

export default nextConfig;
