// Firebase configuration mocked to bypass missing module errors in current environment
// This forces the application into "Demo Mode" automatically.

const app: any = null;
const auth: any = null;
const analytics: any = null;

export { app, auth, analytics };