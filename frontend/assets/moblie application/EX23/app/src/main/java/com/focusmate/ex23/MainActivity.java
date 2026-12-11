package com.focusmate.ex23;

import android.content.Intent;
import android.os.Bundle;
import android.widget.Button;
import android.widget.TextView;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.appcompat.app.AppCompatActivity;

public class MainActivity extends AppCompatActivity {
    private TextView tvReply;

    private final ActivityResultLauncher<Intent> replyLauncher =
            registerForActivityResult(
                    new ActivityResultContracts.StartActivityForResult(),
                    result -> {
                        if (result.getResultCode() == RESULT_OK &&
                                result.getData() != null) {
                            String reply = result.getData().getStringExtra("reply");
                            tvReply.setText("Reply: " + reply);
                        }
                    });

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        tvReply = findViewById(R.id.tvReply);
        Button btnReply = findViewById(R.id.btnReply);

        btnReply.setOnClickListener(v -> {
            Intent intent = new Intent(MainActivity.this, Second_Activity.class);
            replyLauncher.launch(intent);
        });
    }
}
