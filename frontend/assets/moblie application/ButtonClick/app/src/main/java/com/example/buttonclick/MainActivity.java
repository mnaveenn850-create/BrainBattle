package com.example.buttonclick;

import android.os.Bundle;
import android.widget.Button;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;

public class MainActivity extends AppCompatActivity {
    TextView txtMessage;
    Button btnChange;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);

        txtMessage = findViewById(R.id.txtMessage);
        btnChange = findViewById(R.id.btnChange);

        btnChange.setOnClickListener(v ->
                txtMessage.setText("Button Clicked Successfully!")
        );
    }
}
