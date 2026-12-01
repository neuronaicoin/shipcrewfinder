import Head from "../_ui/head";
import { ForgotForm } from "../_ui/auth-forms";

export default function Forgot() {
  return (
    <>
      <Head title="Forgot password" back="/feed/login" />
      <ForgotForm />
    </>
  );
}
