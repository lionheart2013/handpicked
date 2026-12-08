import { oauthAction } from "@/app/actions";

export function OAuthButtons({ verb }: { verb: string }) {
  return (
    <div style={{ display: "grid", gap: ".6rem" }}>
      <form action={oauthAction.bind(null, "google")}>
        <button className="btn ghost" style={{ width: "100%" }}>{verb} with Google</button>
      </form>
      <form action={oauthAction.bind(null, "facebook")}>
        <button className="btn ghost" style={{ width: "100%" }}>{verb} with Facebook</button>
      </form>
    </div>
  );
}
