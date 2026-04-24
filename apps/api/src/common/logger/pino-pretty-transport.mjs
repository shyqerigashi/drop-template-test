import pretty from "pino-pretty";

function formatSql(sql) {
  if (typeof sql !== "string") {
    return String(sql);
  }
  return sql
    .replaceAll(/\bSELECT\b/gi, "\n  SELECT")
    .replaceAll(/\bFROM\b/gi, "\n  FROM")
    .replaceAll(/\bWHERE\b/gi, "\n  WHERE")
    .replaceAll(/\bAND\b/gi, "\n    AND")
    .replaceAll(/\bOR\b/gi, "\n    OR")
    .replaceAll(/\bORDER BY\b/gi, "\n  ORDER BY")
    .replaceAll(/\bGROUP BY\b/gi, "\n  GROUP BY")
    .replaceAll(/\bLIMIT\b/gi, "\n  LIMIT")
    .replaceAll(/\bOFFSET\b/gi, "\n  OFFSET")
    .replaceAll(/\bINSERT INTO\b/gi, "\n  INSERT INTO")
    .replaceAll(/\bUPDATE\b/gi, "\n  UPDATE")
    .replaceAll(/\bSET\b/gi, "\n  SET")
    .replaceAll(/\bJOIN\b/gi, "\n  JOIN")
    .replaceAll(/\bLEFT JOIN\b/gi, "\n  LEFT JOIN")
    .replaceAll(/\bINNER JOIN\b/gi, "\n  INNER JOIN")
    .replaceAll(/\bRETURNING\b/gi, "\n  RETURNING")
    .trim()
    .replaceAll("\n", "\n\t");
}

/**
 * @param {typeof pretty} opts
 */
export default function buildStream(opts) {
  return pretty({
    ...opts,

    colorize: true,
    customPrettifiers: {},
    ignore: "pid,hostname,v,rpc,req,res,sql,params,query,module",
    levelFirst: true,
    messageFormat: (log, messageKey, _levelLabel, { colors }) => {
      const msg = log[messageKey];
      const { req, res, rpc, sql, params, module } = log;

      const requestId = rpc?.id ? colors.dim(` [${rpc.id.slice(0, 8)}]`) : "";

      // HTTP Request
      if (
        req &&
        (msg === "request received" ||
          msg === "request handled" ||
          msg === "no matching procedure found")
      ) {
        const method = colors.cyan(req.method ?? "?");
        const url = colors.gray(req.url ?? "");

        if (msg === "request received") {
          return `${requestId} ${method} ${url}`;
        }
        if (msg === "request handled" && res) {
          const status =
            res.status >= 400
              ? colors.red(res.status)
              : res.status >= 300
                ? colors.yellow(res.status)
                : colors.green(res.status);
          return `${requestId} ${method} ${url} → ${status}`;
        }
        if (msg === "no matching procedure found") {
          return `${requestId} ${method} ${url} → ${colors.yellow("404")}`;
        }
      }

      // SQL Query
      if (sql !== undefined) {
        const formatted = formatSql(sql);
        const paramsPart = params?.length
          ? colors.dim(`\n  params: ${JSON.stringify(params)}`)
          : "";
        return `${requestId} ${colors.magenta("Query")}\n\t${colors.cyan(formatted)}${paramsPart}`;
      }

      if (module) {
        return `[${colors.magenta(module)}] ${msg}`;
      }

      // Plain message
      return msg;
    },

    singleLine: false,

    translateTime: "HH:MM:ss",
  });
}
