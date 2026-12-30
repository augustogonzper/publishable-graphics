# Ejemplo científico multipanel (A/B) en modo \caption usando profiles/tidyplots.json
# Ejecución: Rscript examples/scientific/dose_response.R

library(jsonlite)
library(ggplot2)
library(patchwork)

here_dir <- dirname(normalizePath(sub("^--file=", "", grep("^--file=", commandArgs(FALSE), value = TRUE)[1]), mustWork = FALSE))
if (length(here_dir) == 0 || is.na(here_dir) || here_dir == ".") here_dir <- "examples/scientific"

p <- fromJSON(file.path(here_dir, "..", "..", "profiles", "tidyplots.json"), simplifyVector = TRUE)
preset <- p$presets[["print-double"]]
w_in <- preset$widthIn
h_in <- preset$heightIn

# Datos sintéticos reproducibles (n = 8 réplicas por grupo)
set.seed(42)
times <- c(0, 4, 8, 12, 16, 20, 24)
groups <- list(
  list(name = "Control", base = 1.0, amp = 0.08, rate = 0.12, color = p$context),
  list(name = "10 µM",   base = 1.0, amp = 0.65, rate = 0.16, color = p$categorical[1]),
  list(name = "50 µM",   base = 1.0, amp = 1.35, rate = 0.19, color = p$categorical[3])
)

rep_df <- do.call(rbind, lapply(groups, function(g) {
  do.call(rbind, lapply(1:8, function(r) {
    mu <- g$base + g$amp * (1 - exp(-g$rate * times))
    y <- mu + rnorm(length(times), 0, 0.09)
    data.frame(time = times, group = g$name, rep = r, response = y)
  }))
}))
rep_df$group <- factor(rep_df$group, levels = c("Control", "10 µM", "50 µM"))

sum_df <- aggregate(response ~ time + group, data = rep_df, FUN = function(x) {
  m <- mean(x)
  se <- sd(x) / sqrt(length(x))
  c(mean = m, lo = m - 1.96 * se, hi = m + 1.96 * se)
})
sum_df <- data.frame(time = sum_df$time, group = sum_df$group, sum_df$response)
end_df <- sum_df[sum_df$time == 24, ]
end_df$label_col <- c(p$contextDark, p$categorical[1], p$categorical[3])

pal <- c("Control" = p$context, "10 µM" = p$categorical[1], "50 µM" = p$categorical[3])

base_theme <- theme_minimal(base_size = preset$fontSize) +
  theme(
    plot.background = element_rect(fill = p$background, colour = NA),
    panel.background = element_rect(fill = p$background, colour = NA),
    panel.grid.minor = element_blank(),
    panel.grid.major.x = element_blank(),
    panel.grid.major.y = element_line(colour = p$grid, linewidth = 0.35),
    axis.line = element_line(colour = p$text, linewidth = 0.45),
    axis.ticks = element_line(colour = p$text, linewidth = 0.35),
    axis.ticks.length = unit(-2.5, "pt"),
    axis.text = element_text(colour = p$textSecondary, size = preset$fontSize - 1),
    axis.title = element_text(colour = p$text, size = preset$fontSize),
    legend.position = "none",
    plot.margin = margin(6, 10, 4, 4)
  )

p_a <- ggplot(sum_df, aes(x = time, y = mean, colour = group, fill = group)) +
  geom_ribbon(aes(ymin = lo, ymax = hi), alpha = 0.16, colour = NA) +
  geom_line(linewidth = 0.9) +
  geom_point(size = 1.6) +
  geom_text(
    data = end_df,
    aes(x = time + 0.8, y = mean, label = group),
    colour = end_df$label_col,
    hjust = 0, size = 3.0, fontface = "bold"
  ) +
  scale_colour_manual(values = pal) +
  scale_fill_manual(values = pal) +
  scale_x_continuous(breaks = c(0, 6, 12, 18, 24), limits = c(0, 30.5)) +
  scale_y_continuous(limits = c(0.85, 2.55)) +
  labs(x = "Time (h)", y = "Normalized response (a.u.)") +
  base_theme +
  theme(plot.margin = margin(6, 14, 4, 4))

rep_24 <- rep_df[rep_df$time == 24, ]
end_24 <- end_df

p_b <- ggplot() +
  geom_jitter(
    data = rep_24,
    aes(x = group, y = response, colour = group),
    width = 0.14, size = 1.4, alpha = 0.45
  ) +
  geom_errorbar(
    data = end_24,
    aes(x = group, ymin = lo, ymax = hi, colour = group),
    width = 0.18, linewidth = 0.7
  ) +
  geom_point(
    data = end_24,
    aes(x = group, y = mean, colour = group),
    size = 2.6
  ) +
  geom_text(
    data = end_24,
    aes(x = group, y = hi + 0.08, label = sprintf("%.2f", mean)),
    colour = p$text, size = 2.9, fontface = "bold"
  ) +
  scale_colour_manual(values = pal) +
  scale_y_continuous(limits = c(0.85, 2.55)) +
  labs(x = "Treatment (24 h)", y = NULL) +
  base_theme

fig <- (p_a | p_b) +
  plot_layout(widths = c(1.35, 1)) +
  plot_annotation(
    tag_levels = "A",
    theme = theme(
      plot.background = element_rect(fill = p$background, colour = NA),
      plot.tag = element_text(size = preset$titleSize, face = "bold", colour = p$text)
    )
  )

out_svg <- file.path(here_dir, "dose_response.svg")
out_png <- file.path(here_dir, "dose_response.png")

ggsave(out_svg, fig, width = w_in, height = h_in, device = svglite::svglite)
ragg::agg_png(out_png, width = w_in, height = h_in, units = "in", res = 300)
print(fig)
dev.off()

cat("SVG:", out_svg, "\nPNG:", out_png, "\n")
