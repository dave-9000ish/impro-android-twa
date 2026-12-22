export default {
  data() {
    return {
      permalink: "/.well-known/assetlinks.json",
    };
  },

  render() {
    const packageName = process.env.TWA_PACKAGE_NAME || "social.impro.twa";
    const fingerprints = (
      process.env.TWA_SHA256_FINGERPRINTS ||
      "REPLACE_WITH_YOUR_SHA256_CERT_FINGERPRINT"
    )
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return JSON.stringify(
      [
        {
          relation: ["delegate_permission/common.handle_all_urls"],
          target: {
            namespace: "android_app",
            package_name: packageName,
            sha256_cert_fingerprints: fingerprints,
          },
        },
      ],
      null,
      2,
    );
  },
};
