import React from "react";
import { Camera } from "lucide-react";
import { photoUrl } from "@/services/transfer.mjs";

export function Portrait({ p }) {
  return p.photo ? (
    <img src={photoUrl(p.photo)} alt="" />
  ) : (
    <span aria-hidden="true" className="avatar">
      {(p.first.slice(0, 1) + p.last.slice(0, 1)).toUpperCase() || <Camera />}
    </span>
  );
}
